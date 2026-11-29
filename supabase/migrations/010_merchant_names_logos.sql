-- 010: owner-set merchant name and app domain, plus a small logo per merchant filled by the Mac sync.
-- NOT APPLIED by the task that wrote it (072). Task 076 applies it, after 009.
--
-- What is stored (all on merchants, never on subscriptions: ingest() deletes and rebuilds
-- subscriptions on every sync, so user data there would be lost):
--   * display_name    (existing column): the owner's name for the merchant. Now checked: trimmed,
--                     1..80 chars, no control characters. ingest() still inserts it as the merchant
--                     id with `on conflict (id) do nothing`, so it never overwrites an owner name.
--   * app_domain      : lowercase hostname set by the owner, e.g. 'example.com'. No scheme, path,
--                     port, user-info, IP literal or trailing dot.
--   * logo_data       : a small raster image as a data: URI (png, x-icon, gif, jpeg, webp), at most
--                     28,000 chars (about 20 KB raw). Only the Mac sync writes it, via an RPC.
--   * logo_checked_at : when the sync last tried; a null logo with a recent check means
--                     "tried, nothing usable" and stops refetching for 30 days.
-- The domain is the only thing sent to the icon service, and only from the Mac sync; the database
-- itself never calls out. SVG is excluded because it can carry script. The browser shows the logo
-- as <img src="data:..."> so the CSP (img-src 'self' data:) is unchanged.
-- Changing app_domain clears the logo (trigger below) so the sync fetches the new one.
-- Grants: the web may update display_name and app_domain (added to 003's category_id grant).
-- Nobody gets a grant on logo_data or logo_checked_at; nothing for anon on the table.
-- 003's owner_update policy (using/with check is_owner(), no column list) covers the new columns.
-- ingest() and merchant_categories() are not changed.

-- ---------- columns ----------
alter table public.merchants
  add column app_domain      text,
  add column logo_data       text,
  add column logo_checked_at timestamptz;

-- ---------- checks (table checks bind every writer, including ingest()) ----------
alter table public.merchants
  add constraint merchants_display_name_check check (
    display_name is null
    or (char_length(btrim(display_name)) between 1 and 80
        and display_name = btrim(display_name)
        and display_name !~ '[[:cntrl:]]')),
  add constraint merchants_app_domain_check check (
    app_domain is null
    or (char_length(app_domain) <= 253
        and app_domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$')),
  add constraint merchants_logo_data_check check (
    logo_data is null
    or (char_length(logo_data) <= 28000
        and logo_data ~ '^data:image/(png|x-icon|gif|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$'));

-- ---------- trigger: a new domain clears the old logo ----------
-- Coexists with merchants_categorise (001), which only reacts to category changes; this one only
-- fires on app_domain updates and only touches logo_data and logo_checked_at.
create function public.merchants_logo_reset() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.app_domain is distinct from old.app_domain then
    new.logo_data := null;
    new.logo_checked_at := null;
  end if;
  return new;
end $$;
revoke all on function public.merchants_logo_reset() from public, anon, authenticated;
create trigger merchants_logo_reset before update of app_domain on public.merchants
  for each row execute function public.merchants_logo_reset();

-- ---------- grants ----------
grant update (display_name, app_domain) on public.merchants to authenticated;

-- ---------- merchant_logo_todo ----------
-- Merchants with a domain and no logo, not tried in the last 30 days. Id and domain only, at most 100.
create function public.merchant_logo_todo(token text) returns table (merchant_id text, app_domain text)
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(token, '') = ''
     or token is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  return query
  select m.id, m.app_domain from public.merchants m
  where m.app_domain is not null and m.logo_data is null
    and (m.logo_checked_at is null or m.logo_checked_at < now() - interval '30 days')
  order by m.id
  limit 100;
end $$;
revoke all on function public.merchant_logo_todo(text) from public, authenticated;
grant execute on function public.merchant_logo_todo(text) to anon;

-- ---------- set_merchant_logos ----------
-- p = {token, logos: [{merchant_id, app_domain, logo_data | null}]}, at most 100.
-- Writes only logo_data and logo_checked_at, and only where the domain still matches, so a domain
-- the owner changed during the fetch is not overwritten. logo_data null = tried, nothing usable.
-- A bad entry (not an object, missing id/domain, logo not a string or failing the pattern/length)
-- is skipped and counted, never stored and never raising. An entry that matches no row (unknown
-- id or changed domain) also counts as skipped. Returns {saved, empty, skipped}.
create function public.set_merchant_logos(p jsonb) returns jsonb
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
    if jsonb_typeof(x) is distinct from 'object'
       or jsonb_typeof(x->'merchant_id') is distinct from 'string'
       or jsonb_typeof(x->'app_domain') is distinct from 'string'
       or coalesce(jsonb_typeof(x->'logo_data'), 'null') not in ('string', 'null') then
      n_skipped := n_skipped + 1;
      continue;
    end if;

    logo := x->>'logo_data';  -- JSON null or absent -> SQL null
    -- Same rule as merchants_logo_data_check, checked here so a bad logo skips instead of raising.
    if logo is not null
       and (char_length(logo) > 28000
            or logo !~ '^data:image/(png|x-icon|gif|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$') then
      n_skipped := n_skipped + 1;
      continue;
    end if;

    update public.merchants m set logo_data = logo, logo_checked_at = now()
    where m.id = x->>'merchant_id' and m.app_domain = x->>'app_domain';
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
revoke all on function public.set_merchant_logos(jsonb) from public, authenticated;
grant execute on function public.set_merchant_logos(jsonb) to anon;
