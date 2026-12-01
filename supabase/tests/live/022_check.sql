-- Live check for migration 022 (subscription link logos), task 200.
-- Needs 001..021 live (guard below). 022 is embedded verbatim and skipped when already live
-- (subscription_links.logo_data exists); check_embed.py proves it is byte-identical:
--   python3 -I supabase/tests/live/check_embed.py 022_check.sql 022_link_logos.sql
-- ONE transaction, never commits: the first failed assertion raises '022 FAIL: <name> ...'; a clean run ends with
-- the deliberate error '022 PASS: N assertions, 0 FAIL' and `rollback;`. Send as ONE execute_sql query.
-- Only made-up data: ZZTEST link names, example.com domains, a made-up token (set in this transaction only).
-- Real links are never read, printed or changed (every query filters on ZZTEST names or ids).
-- owner = 00..a001.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regclass('public.subscription_links') is null or to_regprocedure('public.is_owner()') is null
     or to_regprocedure('public.set_merchant_logos(jsonb)') is null then
    raise exception 'live guard: 001-021 are not live (subscription_links, is_owner or set_merchant_logos missing); apply them first';
  end if;
end $g$;
-- Fingerprint of ingest() and the 010 logo RPCs before 022, compared at the end (022 must not change them).
select set_config('live_check.fp', (select string_agg(md5(pg_get_functiondef(p.oid)), ',' order by p.proname)
  from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('ingest', 'merchant_logo_todo', 'set_merchant_logos')), true);
do $mig$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'subscription_links' and column_name = 'logo_data') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 022:live', true); return; end if;
  execute $sql022$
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
$sql022$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 022:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001'), ('ingest_token', 'zztest-token-not-real')
  on conflict (key) do update set value = excluded.value;
-- run: execute one statement as a role (null = session role); returns the scalar as text, or 'ERR:<sqlstate>:<message>'
create function pg_temp.run(p_role text, p_uid text, p_sql text) returns text language plpgsql as $f$
declare v text;
begin
  if p_role is not null then
    perform set_config('request.jwt.claims', case when p_uid is null then json_build_object('role', p_role)::text else json_build_object('sub', p_uid, 'role', p_role)::text end, true);
    perform set_config('request.jwt.claim.sub', coalesce(p_uid, ''), true); perform set_config('role', p_role, true);
  end if;
  begin execute p_sql into v; exception when others then v := 'ERR:' || sqlstate || ':' || sqlerrm; end;
  perform set_config('role', 'none', true); perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  return v;
end $f$;
-- o / a / s: run as owner / anon / session role
create function pg_temp.o(p_sql text) returns text language sql as $f$ select pg_temp.run('authenticated', '00000000-0000-4000-8000-00000000a001', p_sql) $f$;
create function pg_temp.a(p_sql text) returns text language sql as $f$ select pg_temp.run('anon', null, p_sql) $f$;
create function pg_temp.s(p_sql text) returns text language sql as $f$ select pg_temp.run(null, null, p_sql) $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '022 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create function pg_temp.starts(p_name text, p_got text, p_prefix text) returns void language plpgsql as $f$
begin
  if p_got is null or left(p_got, length(p_prefix)) <> p_prefix then raise exception '022 FAIL: % (got %, want %...)', p_name, p_got, p_prefix; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- id of a ZZTEST link by name
create function pg_temp.lid(p_name text) returns bigint language sql as $f$ select id from public.subscription_links where name = p_name $f$;
-- set: call set_link_logos as anon with the made-up token and the given logos array; returns the reply as text
create function pg_temp.setl(p_logos text) returns text language sql as $f$
  select pg_temp.a(format('select public.set_link_logos(%L::jsonb)::text', '{"token":"zztest-token-not-real","logos":' || p_logos || '}')) $f$;

-- Made-up links (merchant_id null, so no merchants are touched).
insert into public.subscription_links (currency, amount, name, app_domain) values
  ('USD', 1, 'ZZTEST L1', 'one.example.com'), ('USD', 1, 'ZZTEST L2', 'two.example.com'),
  ('USD', 1, 'ZZTEST L3', 'three.example.com'), ('USD', 1, 'ZZTEST L4', 'four.example.com'),
  ('USD', 1, 'ZZTEST L5', 'five.example.com'), ('USD', 1, 'ZZTEST L6', null);

do $$
declare
  png constant text := 'data:image/png;base64,iVBORw0KGgo=';
  rel text;
begin
  -- ===== columns, checks, grants =====
  perform pg_temp.eq('logo_data and logo_checked_at exist', pg_temp.s($q$select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'subscription_links' and column_name in ('logo_data', 'logo_checked_at')$q$), '2');
  perform pg_temp.eq('no icon column (owner decision 2026-12-01)', pg_temp.s($q$select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'subscription_links' and column_name like '%icon%'$q$), '0');
  perform pg_temp.eq('nobody has insert/update on the logo columns', pg_temp.s($q$select count(*) from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'subscription_links' and column_name in ('logo_data', 'logo_checked_at')
      and privilege_type in ('INSERT', 'UPDATE') and grantee in ('anon', 'authenticated', 'PUBLIC')$q$), '0');
  perform pg_temp.eq('anon still has no grant on the table', pg_temp.s($q$select count(*) from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'subscription_links' and grantee = 'anon'$q$), '0');
  perform pg_temp.starts('owner cannot update logo_data', pg_temp.o(format(
    'with r as (update public.subscription_links set logo_data = %L where name = ''ZZTEST L1'' returning 1) select count(*) from r', png)), 'ERR:42501');
  perform pg_temp.starts('owner cannot update logo_checked_at', pg_temp.o(
    'with r as (update public.subscription_links set logo_checked_at = now() where name = ''ZZTEST L1'' returning 1) select count(*) from r'), 'ERR:42501');
  perform pg_temp.starts('owner cannot insert logo_data', pg_temp.o(format(
    'with r as (insert into public.subscription_links (currency, amount, name, logo_data) values (''USD'', 1, ''ZZTEST x'', %L) returning 1) select count(*) from r', png)), 'ERR:42501');
  perform pg_temp.eq('owner reads logo columns of a link', pg_temp.o(
    'select count(*) from public.subscription_links where name = ''ZZTEST L1'' and logo_data is null and logo_checked_at is null'), '1');
  perform pg_temp.starts('check: svg logo refused', pg_temp.s(
    $q$update public.subscription_links set logo_data = 'data:image/svg+xml;base64,PHN2Zz4=' where name = 'ZZTEST L1'$q$), 'ERR:23514');
  perform pg_temp.starts('check: http logo refused', pg_temp.s(
    $q$update public.subscription_links set logo_data = 'https://example.com/x.png' where name = 'ZZTEST L1'$q$), 'ERR:23514');
  perform pg_temp.starts('check: 28,001-char logo refused', pg_temp.s(format(
    'update public.subscription_links set logo_data = %L where name = ''ZZTEST L1''', 'data:image/png;base64,' || repeat('A', 28001 - 22))), 'ERR:23514');
  perform pg_temp.eq('check: 28,000-char png accepted', pg_temp.s(format(
    'with r as (update public.subscription_links set logo_data = %L where name = ''ZZTEST L1'' returning 1) select count(*) from r',
    'data:image/png;base64,' || repeat('A', 28000 - 22))), '1');

  -- ===== trigger: only a changed app_domain clears the logo =====
  update public.subscription_links set logo_data = png, logo_checked_at = now() where name = 'ZZTEST L1';
  perform pg_temp.eq('owner rename keeps the logo', pg_temp.o(
    $q$with r as (update public.subscription_links set note = 'ZZTEST kept' where name = 'ZZTEST L1' returning logo_data, logo_checked_at)
       select count(*) from r where logo_data is not null and logo_checked_at is not null$q$), '1');
  perform pg_temp.eq('owner same app_domain keeps the logo', pg_temp.o(
    $q$with r as (update public.subscription_links set app_domain = 'one.example.com' where name = 'ZZTEST L1' returning logo_data)
       select count(*) from r where logo_data is not null$q$), '1');
  perform pg_temp.eq('owner new app_domain clears logo and logo_checked_at', pg_temp.o(
    $q$with r as (update public.subscription_links set app_domain = 'uno.example.com' where name = 'ZZTEST L1' returning logo_data, logo_checked_at)
       select count(*) from r where logo_data is null and logo_checked_at is null$q$), '1');
  update public.subscription_links set logo_data = png, logo_checked_at = now() where name = 'ZZTEST L1';
  perform pg_temp.eq('owner clearing app_domain clears the logo', pg_temp.o(
    $q$with r as (update public.subscription_links set app_domain = null where name = 'ZZTEST L1' returning logo_data)
       select count(*) from r where logo_data is null$q$), '1');
  update public.subscription_links set app_domain = 'one.example.com' where name = 'ZZTEST L1';

  -- ===== RPC grants and fail-closed token =====
  perform pg_temp.eq('authenticated cannot execute link_logo_todo / set_link_logos', pg_temp.s(
    $q$select (has_function_privilege('authenticated', 'public.link_logo_todo(text)', 'execute')
            or has_function_privilege('authenticated', 'public.set_link_logos(jsonb)', 'execute'))::text$q$), 'false');
  perform pg_temp.eq('PUBLIC cannot execute either', pg_temp.s(
    $q$select count(*) from information_schema.routine_privileges where routine_schema = 'public'
       and routine_name in ('link_logo_todo', 'set_link_logos', 'subscription_links_logo_reset') and grantee = 'PUBLIC'$q$), '0');
  perform pg_temp.eq('anon can execute both (token-gated)', pg_temp.s(
    $q$select (has_function_privilege('anon', 'public.link_logo_todo(text)', 'execute')
            and has_function_privilege('anon', 'public.set_link_logos(jsonb)', 'execute'))::text$q$), 'true');
  perform pg_temp.eq('trigger function not executable by anon or authenticated', pg_temp.s(
    $q$select (has_function_privilege('anon', 'public.subscription_links_logo_reset()', 'execute')
            or has_function_privilege('authenticated', 'public.subscription_links_logo_reset()', 'execute'))::text$q$), 'false');
  perform pg_temp.eq('both RPCs are security definer with an empty search_path', pg_temp.s(
    $q$select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in ('link_logo_todo', 'set_link_logos')
       and prosecdef and proconfig = array['search_path=""']$q$), '2');
  perform pg_temp.starts('owner execute link_logo_todo denied', pg_temp.o(
    $q$select count(*) from public.link_logo_todo('zztest-token-not-real')$q$), 'ERR:42501');
  foreach rel in array array['zztest-wrong', ''] loop
    perform pg_temp.starts('link_logo_todo token ' || quote_literal(rel) || ' raises', pg_temp.a(
      format('select count(*) from public.link_logo_todo(%L)', rel)), 'ERR:P0001:bad token');
  end loop;
  perform pg_temp.starts('link_logo_todo null token raises', pg_temp.a('select count(*) from public.link_logo_todo(null)'), 'ERR:P0001:bad token');
  foreach rel in array array['{"token":"zztest-wrong","logos":[]}', '{"token":"","logos":[]}', '{"logos":[]}', '{"token":null,"logos":[]}'] loop
    perform pg_temp.starts('set_link_logos ' || rel || ' raises', pg_temp.a(
      format('select public.set_link_logos(%L::jsonb)::text', rel)), 'ERR:P0001:bad token');
  end loop;
  delete from private.config where key = 'ingest_token';
  perform pg_temp.starts('no ingest_token stored: link_logo_todo fails closed', pg_temp.a(
    $q$select count(*) from public.link_logo_todo('zztest-token-not-real')$q$), 'ERR:P0001:bad token');
  perform pg_temp.starts('no ingest_token stored: set_link_logos fails closed', pg_temp.setl('[]'), 'ERR:P0001:bad token');
  insert into private.config (key, value) values ('ingest_token', 'zztest-token-not-real');

  -- ===== link_logo_todo: domain, no logo, not tried in 30 days =====
  update public.subscription_links set logo_data = null, logo_checked_at = null where name like 'ZZTEST L%';
  update public.subscription_links set logo_checked_at = now() - interval '1 day' where name = 'ZZTEST L3';
  update public.subscription_links set logo_checked_at = now() - interval '31 days' where name = 'ZZTEST L4';
  update public.subscription_links set logo_data = png where name = 'ZZTEST L5';
  perform pg_temp.eq('todo: never-tried and 31-day-old links with a domain and no logo, id and domain only', pg_temp.a(
    $q$select string_agg(t.app_domain, ',' order by t.app_domain) from public.link_logo_todo('zztest-token-not-real') t
       where t.app_domain like '%.example.com' and t.app_domain in ('one.example.com','two.example.com','three.example.com','four.example.com','five.example.com')$q$),
    'four.example.com,one.example.com,two.example.com');
  perform pg_temp.eq('todo returns exactly two columns', pg_temp.s(
    $q$select pg_get_function_result('public.link_logo_todo(text)'::regprocedure)$q$), 'TABLE(link_id bigint, app_domain text)');
  insert into public.subscription_links (currency, amount, name, app_domain)
    select 'USD', 1, 'ZZTEST BULK ' || g, 'b' || g || '.example.com' from generate_series(1, 101) g;
  perform pg_temp.eq('todo returns at most 100 rows', pg_temp.a($q$select count(*) from public.link_logo_todo('zztest-token-not-real')$q$), '100');
  delete from public.subscription_links where name like 'ZZTEST BULK %';

  -- ===== set_link_logos =====
  perform pg_temp.eq('set: valid png saved', pg_temp.setl(format('[{"link_id":%s,"app_domain":"two.example.com","logo_data":"%s"}]', pg_temp.lid('ZZTEST L2'), png)),
    '{"empty": 0, "saved": 1, "skipped": 0}');
  perform pg_temp.eq('set: png and checked_at stored', pg_temp.s(format(
    'select count(*) from public.subscription_links where name = ''ZZTEST L2'' and logo_data = %L and logo_checked_at = now()', png)), '1');
  perform pg_temp.eq('set: null = tried (empty)', pg_temp.setl(format('[{"link_id":%s,"app_domain":"four.example.com","logo_data":null}]', pg_temp.lid('ZZTEST L4'))),
    '{"empty": 1, "saved": 0, "skipped": 0}');
  perform pg_temp.eq('set: tried link has no logo and is no longer todo', pg_temp.a(
    $q$select count(*) from public.link_logo_todo('zztest-token-not-real') where app_domain in ('two.example.com', 'four.example.com')$q$), '0');
  perform pg_temp.eq('set: absent logo_data = tried (empty)', pg_temp.setl(format('[{"link_id":%s,"app_domain":"one.example.com"}]', pg_temp.lid('ZZTEST L1'))),
    '{"empty": 1, "saved": 0, "skipped": 0}');
  perform pg_temp.eq('set: changed domain skipped, nothing stored', pg_temp.setl(format('[{"link_id":%s,"app_domain":"old.example.com","logo_data":"%s"}]', pg_temp.lid('ZZTEST L3'), png)),
    '{"empty": 0, "saved": 0, "skipped": 1}');
  perform pg_temp.eq('set: unknown id skipped', pg_temp.setl(format('[{"link_id":999999999999999999,"app_domain":"one.example.com","logo_data":"%s"}]', png)),
    '{"empty": 0, "saved": 0, "skipped": 1}');
  perform pg_temp.eq('set: bad entries skipped, never raising', pg_temp.setl(format('[%s]', concat_ws(',',
      format('{"link_id":"%s","app_domain":"three.example.com","logo_data":"%s"}', pg_temp.lid('ZZTEST L3'), png),  -- id as a string
      format('{"link_id":%s.5,"app_domain":"three.example.com","logo_data":"%s"}', pg_temp.lid('ZZTEST L3'), png), -- fractional id
      format('{"link_id":-%s,"app_domain":"three.example.com","logo_data":"%s"}', pg_temp.lid('ZZTEST L3'), png),  -- negative id
      format('{"link_id":1%s,"app_domain":"three.example.com","logo_data":"%s"}', repeat('0', 20), png),          -- too big for bigint
      format('{"link_id":true,"app_domain":"three.example.com","logo_data":"%s"}', png),
      format('{"app_domain":"three.example.com","logo_data":"%s"}', png),
      format('{"link_id":%s,"app_domain":5,"logo_data":"%s"}', pg_temp.lid('ZZTEST L3'), png),
      format('{"link_id":%s,"app_domain":"three.example.com","logo_data":5}', pg_temp.lid('ZZTEST L3')),
      format('{"link_id":%s,"app_domain":"three.example.com","logo_data":"data:image/svg+xml;base64,PHN2Zz4="}', pg_temp.lid('ZZTEST L3')),
      format('{"link_id":%s,"app_domain":"three.example.com","logo_data":"https://example.com/a.png"}', pg_temp.lid('ZZTEST L3')),
      format('{"link_id":%s,"app_domain":"three.example.com","logo_data":"data:image/png;base64,%s"}', pg_temp.lid('ZZTEST L3'), repeat('A', 28000)),
      '"x"', 'null'))),
    '{"empty": 0, "saved": 0, "skipped": 13}');
  perform pg_temp.eq('set: skipped entries left L3 untouched', pg_temp.s(
    $q$select count(*) from public.subscription_links where name = 'ZZTEST L3' and logo_data is null and logo_checked_at < now()$q$), '1');
  perform pg_temp.eq('set: link with no domain never matches', pg_temp.setl(format('[{"link_id":%s,"app_domain":"","logo_data":null}]', pg_temp.lid('ZZTEST L6'))),
    '{"empty": 0, "saved": 0, "skipped": 1}');
  perform pg_temp.starts('set: logos not an array raises', pg_temp.a(
    $q$select public.set_link_logos('{"token":"zztest-token-not-real","logos":{}}'::jsonb)::text$q$), 'ERR:P0001:logos must be');
  perform pg_temp.starts('set: 101 logos raises', pg_temp.setl(
    (select jsonb_agg(jsonb_build_object('link_id', 1, 'app_domain', 'one.example.com')) from generate_series(1, 101))::text), 'ERR:P0001:logos must be');
  perform pg_temp.eq('set: a merchant entry does not touch links', pg_temp.setl('[{"merchant_id":"ZZTEST SHOP","app_domain":"one.example.com","logo_data":null}]'),
    '{"empty": 0, "saved": 0, "skipped": 1}');

  -- ===== nothing else changed =====
  perform pg_temp.eq('ingest(), merchant_logo_todo and set_merchant_logos unchanged', pg_temp.s(
    $q$select string_agg(md5(pg_get_functiondef(p.oid)), ',' order by p.proname) from pg_proc p
       where p.pronamespace = 'public'::regnamespace and p.proname in ('ingest', 'merchant_logo_todo', 'set_merchant_logos')$q$),
    current_setting('live_check.fp', true));
  perform pg_temp.eq('no real link was written in this transaction', pg_temp.s(
    $q$select count(*) from public.subscription_links where name not like 'ZZTEST%' and (logo_checked_at = now() or updated_at = now())$q$), '0');

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '022 PASS: % assertions, 0 FAIL (%)', current_setting('live_check.n', true), current_setting('live_check.applied', true);
end $$;
rollback;
