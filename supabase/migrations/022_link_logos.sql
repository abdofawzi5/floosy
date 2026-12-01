-- 022: a logo per subscription link, filled by the Mac sync from the link's app_domain, exactly like
-- merchant logos (010). NOT APPLIED by the task that wrote it (200). Task 202 applies it, after 021,
-- with the owner's go-ahead.
--
-- Why per link: every App Store charge shares one merchant (the Apple bill), so a merchant logo would
-- be the same for all of them. The link's app_domain is per subscription (design: subscription-logos).
-- Owner decision 2026-12-01: no icon column; only the two logo columns below.
--   * logo_data       : a small raster image as a data: URI (png, x-icon, gif, jpeg, webp), at most
--                     28,000 chars. Same check as merchants_logo_data_check (010). No SVG, no http(s).
--   * logo_checked_at : when the sync last tried; a null logo with a recent check means "tried,
--                     nothing usable" and stops refetching for 30 days.
-- Changing app_domain clears both (trigger below) so the sync fetches the new one.
-- Grants: no insert or update grant on the new columns for anyone (021's column lists do not name
-- them); the owner reads them through 021's table-level select and owner_select policy. Nothing for anon.
-- New RPCs link_logo_todo(token) and set_link_logos(p): same fail-closed token check as 010 (the
-- ingest_token in private.config), executable by anon only, reach only id, app_domain, logo_data and
-- logo_checked_at of subscription_links. Only the domain leaves the Mac (sync step). The sync writing
-- a logo also bumps updated_at (021's touch trigger); nothing reads updated_at as "owner edit" today.
-- ingest(), merchant_logo_todo and set_merchant_logos are not changed.
-- Manual steps: none.

-- ---------- columns and checks ----------
alter table public.subscription_links
  add column logo_data       text,
  add column logo_checked_at timestamptz,
  add constraint subscription_links_logo_data_check check (
    logo_data is null
    or (char_length(logo_data) <= 28000
        and logo_data ~ '^data:image/(png|x-icon|gif|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$'));

-- ---------- trigger: a new domain clears the old logo ----------
create function public.subscription_links_logo_reset() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.app_domain is distinct from old.app_domain then
    new.logo_data := null;
    new.logo_checked_at := null;
  end if;
  return new;
end $$;
revoke all on function public.subscription_links_logo_reset() from public, anon, authenticated;
create trigger subscription_links_logo_reset before update of app_domain on public.subscription_links
  for each row execute function public.subscription_links_logo_reset();

-- ---------- link_logo_todo ----------
-- Links with a domain and no logo, not tried in the last 30 days. Id and domain only, at most 100.
create function public.link_logo_todo(token text) returns table (link_id bigint, app_domain text)
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(token, '') = ''
     or token is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  return query
  select l.id, l.app_domain from public.subscription_links l
  where l.app_domain is not null and l.logo_data is null
    and (l.logo_checked_at is null or l.logo_checked_at < now() - interval '30 days')
  order by l.id
  limit 100;
end $$;
revoke all on function public.link_logo_todo(text) from public, authenticated;
grant execute on function public.link_logo_todo(text) to anon;

-- ---------- set_link_logos ----------
-- p = {token, logos: [{link_id, app_domain, logo_data | null}]}, at most 100.
-- Writes only logo_data and logo_checked_at, and only where the domain still matches, so a domain
-- the owner changed during the fetch is not overwritten. logo_data null = tried, nothing usable.
-- A bad entry (not an object, link_id not a whole JSON number, domain not a string, logo not a
-- string or failing the pattern/length) is skipped and counted, never stored and never raising.
-- An entry that matches no row (unknown id or changed domain) also counts as skipped.
-- Returns {saved, empty, skipped}.
create function public.set_link_logos(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  x jsonb; logo text; n int;
  n_saved int := 0; n_empty int := 0; n_skipped int := 0;
begin
  if coalesce(p->>'token', '') = ''
     or p->>'token' is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  if jsonb_typeof(p->'logos') is distinct from 'array' or jsonb_array_length(p->'logos') > 100 then
    raise exception 'logos must be an array of at most 100 items';
  end if;

  for x in select e from jsonb_array_elements(p->'logos') e loop
    -- link_id: a JSON number of 1..18 digits, so the bigint cast below cannot raise.
    if jsonb_typeof(x) is distinct from 'object'
       or jsonb_typeof(x->'link_id') is distinct from 'number'
       or (x->>'link_id') !~ '^[0-9]{1,18}$'
       or jsonb_typeof(x->'app_domain') is distinct from 'string'
       or coalesce(jsonb_typeof(x->'logo_data'), 'null') not in ('string', 'null') then
      n_skipped := n_skipped + 1;
      continue;
    end if;

    logo := x->>'logo_data';  -- JSON null or absent -> SQL null
    -- Same rule as subscription_links_logo_data_check, checked here so a bad logo skips instead of raising.
    if logo is not null
       and (char_length(logo) > 28000
            or logo !~ '^data:image/(png|x-icon|gif|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$') then
      n_skipped := n_skipped + 1;
      continue;
    end if;

    update public.subscription_links l set logo_data = logo, logo_checked_at = now()
    where l.id = (x->>'link_id')::bigint and l.app_domain = x->>'app_domain';
    get diagnostics n = row_count;

    if n = 0 then
      n_skipped := n_skipped + 1;
    elsif logo is null then
      n_empty := n_empty + 1;
    else
      n_saved := n_saved + 1;
    end if;
  end loop;

  return jsonb_build_object('saved', n_saved, 'empty', n_empty, 'skipped', n_skipped);
end $$;
revoke all on function public.set_link_logos(jsonb) from public, authenticated;
grant execute on function public.set_link_logos(jsonb) to anon;
