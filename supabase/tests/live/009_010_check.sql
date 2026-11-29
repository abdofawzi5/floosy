-- Compact live check for migrations 009 and 010 only (tasks 055 / 073). Needs 003..008 already live.
-- Same pattern as ../rls_check.sql: one transaction, never commits; the last DO block RAISES the full
-- report (always, while live_check.always_report = 'on'), so nothing is saved. Send as ONE execute_sql query.
-- 009 / 010 are embedded verbatim from supabase/migrations and skipped when already live.
-- views_check.sql: no view or view check touches 009/010 columns, so nothing is taken from it.
-- Only made-up data: ZZTEST ids, fake uuids, fake token. Real private.config rows are overwritten
-- inside the transaction only; rollback restores them.
begin;
select set_config('live_check.always_report', 'on', true);
select set_config('live_check.applied', 'migrations:', true);

do $mig$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'categories' and column_name = 'color_hex') then
    raise notice 'migration 009: already applied, testing live state';
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 009:live', true);
    return;
  end if;
  raise notice 'migration 009: not live, applying inside this transaction';
  execute $sql09$
-- 009: custom colours for categories and tags; categories.icon can hold any Lucide icon name.
-- NOT APPLIED by the task that wrote it (053). Task 057 applies it.
--
-- What changes and why:
--   * categories.color_hex and tags.color_hex: nullable text '#RRGGBB'. Existing rows stay null.
--   * Decision: `color` (smallint preset 0..9 -> --pal-N) stays required as the fallback preset.
--     categories.owner_insert keeps `color is not null` and tags.color stays not null.
--     A custom row stores color_hex plus a preset index in color; the web sends both.
--     So no policy changes: 005's owner_insert/owner_update on both tables never mention color_hex.
--   * categories.icon: the 16-name check from 005 is dropped and replaced by a named format check
--     (lowercase letters, digits, hyphen, 1..48 chars). Default 'card' and not null stay.
--     All 16 old names pass it, so existing rows are unchanged. The DB does not know which names
--     exist in Lucide; the web falls back to the tag icon for an unknown name.
--   * Grants: column grants add to what 005 granted; the full 005 column lists are repeated here
--     anyway so each statement shows the whole set. icon grants are unchanged (already in 005).
--     Nothing for anon.
--   * Views: none select categories/tags colour or icon (v_spending reads only name and type;
--     the web reads the tables directly under 003/005 select grants), so no view changes.
-- ingest() and merchant_categories() are not changed; neither lists icon names.

-- ---------- colour ----------
alter table categories add column color_hex text check (color_hex ~ '^#[0-9A-Fa-f]{6}$');
alter table tags       add column color_hex text check (color_hex ~ '^#[0-9A-Fa-f]{6}$');

-- ---------- icon: drop 005's inline check by lookup (its name was generated, not chosen) ----------
do $$
declare r record; n int := 0;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_attribute a on a.attrelid = con.conrelid and a.attname = 'icon'
    where con.conrelid = 'public.categories'::regclass
      and con.contype = 'c'
      and con.conkey = array[a.attnum]
  loop
    execute format('alter table public.categories drop constraint %I', r.conname);
    n := n + 1;
  end loop;
  if n <> 1 then
    raise exception 'expected one icon check on categories, found %', n;
  end if;
end $$;

-- Postgres regex: $ is end of string only (not newline-sensitive), so a trailing newline fails.
alter table categories add constraint categories_icon_format check (icon ~ '^[a-z0-9-]{1,48}$');

-- ---------- grants (full 005 column sets plus color_hex) ----------
grant insert (name, name_ar, icon, color, color_hex, monthly_budget_egp) on categories to authenticated;
grant update (name, name_ar, icon, color, color_hex, disabled, monthly_budget_egp) on categories to authenticated;

grant insert (name, name_ar, color, color_hex) on tags to authenticated;
grant update (name, name_ar, color, color_hex, disabled) on tags to authenticated;
$sql09$;
  perform set_config('live_check.applied', current_setting('live_check.applied') || ' 009:embedded', true);
end $mig$;

do $mig$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'merchants' and column_name = 'app_domain') then
    raise notice 'migration 010: already applied, testing live state';
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 010:live', true);
    return;
  end if;
  raise notice 'migration 010: not live, applying inside this transaction';
  execute $sql10$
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
$sql10$;
  perform set_config('live_check.applied', current_setting('live_check.applied') || ' 010:embedded', true);
end $mig$;

-- ---------- made-up fixtures ----------
insert into private.config (key, value) values
  ('owner_uid', '00000000-0000-4000-8000-00000000a001'), ('ingest_token', 'zztest-token-not-real')
on conflict (key) do update set value = excluded.value;
insert into categories (id, name, type) values
  ('uncategorised', 'Uncategorised', 'expense'), ('zz_test_a', 'ZZTEST Category A', 'expense'),
  ('zz_test_b', 'ZZTEST Category B', 'expense')
on conflict (id) do nothing;
update categories set name_ar = 'ZZTEST فئة', color = 1 where id like 'zz_test_%';
insert into tags (id, name, name_ar, color, disabled) values ('zztest-tag-1', 'ZZTEST Tag 1', 'ZZTEST وسم 1', 1, false);
insert into merchants (id, display_name) values ('ZZTEST SHOP 1', 'ZZTEST SHOP 1'), ('ZZTEST SHOP 2', 'ZZTEST SHOP 2');
update merchants set category_id = 'uncategorised', category_source = 'none' where id like 'ZZTEST SHOP %';

-- ---------- check harness ----------
create temp table rls_results (n serial, check_name text, result text, detail text);
-- p_role: 'anon' | 'authenticated' | null (session role). p_sql returns one number.
-- p_expect: positive | zero | zero_or_denied | denied (42501) | raises (P0001) | state:NNNNN (exact SQLSTATE)
create function pg_temp.chk(p_name text, p_role text, p_uid text, p_sql text, p_expect text)
returns void language plpgsql as $f$
declare v_n numeric; v_state text; v_msg text; v_pass boolean;
begin
  if p_role is not null then
    perform set_config('request.jwt.claims',
      case when p_uid is null then json_build_object('role', p_role)::text
           else json_build_object('sub', p_uid, 'role', p_role)::text end, true);
    perform set_config('request.jwt.claim.sub', coalesce(p_uid, ''), true);
    perform set_config('role', p_role, true);
  end if;
  begin
    execute p_sql into v_n;
  exception when others then
    v_state := sqlstate; v_msg := sqlerrm;
  end;
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  v_pass := case when p_expect like 'state:%' then v_state = substr(p_expect, 7) else case p_expect
    when 'positive'       then v_state is null and v_n > 0
    when 'zero'           then v_state is null and v_n = 0
    when 'zero_or_denied' then v_state = '42501' or (v_state is null and v_n = 0)
    when 'denied'         then v_state = '42501'
    when 'raises'         then v_state = 'P0001' end end;
  insert into rls_results (check_name, result, detail) values (p_name, case when v_pass then 'PASS' else 'FAIL' end,
    'expect ' || p_expect || case when v_pass then '' when v_state is not null
      then format('; got error %s: %s', v_state, v_msg) else format('; got %s', v_n) end);
  raise notice '% % (%)', case when v_pass then 'PASS' else 'FAIL' end, p_name, p_expect;
end $f$;

-- ---------- checks ----------
do $$
declare
  owner_id constant text := '00000000-0000-4000-8000-00000000a001';
  other_id constant text := '00000000-0000-4000-8000-00000000b002';
  tok constant text := 'zztest-token-not-real';
  rel text; i int;
  -- writes by anon / non-owner (009 colour, icon; 010 merchant columns)
  w constant text[] := array[
    $q$with i as (insert into categories (name, name_ar, color, color_hex) values ('ZZTEST x', 'ZZTEST x', 3, '#112233') returning 1) select count(*) from i$q$,
    $q$with u as (update categories set color_hex = '#112233' where id = 'zz_test_a' returning 1) select count(*) from u$q$,
    $q$with i as (insert into tags (name, name_ar, color, color_hex) values ('ZZTEST x', 'ZZTEST x', 3, '#112233') returning 1) select count(*) from i$q$,
    $q$with u as (update tags set color_hex = '#112233' where id = 'zztest-tag-1' returning 1) select count(*) from u$q$,
    $q$with i as (insert into categories (name, name_ar, icon, color) values ('ZZTEST x', 'ZZTEST x', 'shopping-cart', 3) returning 1) select count(*) from i$q$,
    $q$with u as (update categories set icon = 'shopping-cart' where id = 'zz_test_b' returning 1) select count(*) from u$q$,
    $q$with u as (update merchants set display_name = 'ZZTEST x' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$,
    $q$with u as (update merchants set app_domain = 'example.com' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$,
    $q$with u as (update merchants set logo_data = 'data:image/png;base64,AAAA' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$];
  wn constant text[] := array['insert category color_hex','update category color_hex','insert tag color_hex','update tag color_hex',
    'insert category icon','update category icon','update merchants.display_name','update merchants.app_domain','update merchants.logo_data'];
begin
  -- D3b. 009: custom colour (color_hex) and free icon names
  perform pg_temp.chk('009 existing test categories have null color_hex', null, null,
    $q$select count(*) from categories where id like 'zz_test_%' and color_hex is not null$q$, 'zero');
  perform pg_temp.chk('009 existing test tags have null color_hex', null, null,
    $q$select count(*) from tags where id like 'zztest-tag-%' and color_hex is not null$q$, 'zero');
  perform pg_temp.chk('009 owner insert category with hex and preset', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar, color, color_hex) values ('ZZTEST hex', 'ZZTEST hex', 3, '#1a2B3c') returning 1) select count(*) from i$q$, 'positive');
  perform pg_temp.chk('009 owner insert category preset only (null hex)', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar, color) values ('ZZTEST nohex', 'ZZTEST nohex', 3) returning color_hex) select count(*) from i where color_hex is null$q$, 'positive');
  perform pg_temp.chk('009 owner update category color_hex', 'authenticated', owner_id,
    $q$with u as (update categories set color_hex = '#FFFFFF' where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('009 owner update category color_hex to null', 'authenticated', owner_id,
    $q$with u as (update categories set color_hex = null where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('009 owner update category preset colour', 'authenticated', owner_id,
    $q$with u as (update categories set color = 5 where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('009 owner insert tag with hex and preset', 'authenticated', owner_id,
    $q$with i as (insert into tags (name, name_ar, color, color_hex) values ('ZZTEST Tag hex', 'ZZTEST وسم', 3, '#00ff7F') returning 1) select count(*) from i$q$, 'positive');
  perform pg_temp.chk('009 owner update tag color_hex', 'authenticated', owner_id,
    $q$with u as (update tags set color_hex = '#123456' where id = 'zztest-tag-1' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('009 owner update tag color_hex to null', 'authenticated', owner_id,
    $q$with u as (update tags set color_hex = null where id = 'zztest-tag-1' returning 1) select count(*) from u$q$, 'positive');
  foreach rel in array array['red', '#12345', '#GGGGGG', '1234567', '#1234567', E'#12345\n', ''] loop
    perform pg_temp.chk('009 owner update category bad hex ' || to_json(rel)::text, 'authenticated', owner_id,
      format('with u as (update categories set color_hex = %L where id = ''zz_test_a'' returning 1) select count(*) from u', rel), 'state:23514');
    perform pg_temp.chk('009 owner insert category bad hex ' || to_json(rel)::text, 'authenticated', owner_id,
      format('with i as (insert into categories (name, name_ar, color, color_hex) values (''ZZTEST bad'', ''ZZTEST bad'', 3, %L) returning 1) select count(*) from i', rel), 'state:23514');
    perform pg_temp.chk('009 owner update tag bad hex ' || to_json(rel)::text, 'authenticated', owner_id,
      format('with u as (update tags set color_hex = %L where id = ''zztest-tag-1'' returning 1) select count(*) from u', rel), 'state:23514');
    perform pg_temp.chk('009 owner insert tag bad hex ' || to_json(rel)::text, 'authenticated', owner_id,
      format('with i as (insert into tags (name, name_ar, color, color_hex) values (''ZZTEST bad'', ''ZZTEST bad'', 3, %L) returning 1) select count(*) from i', rel), 'state:23514');
  end loop;
  perform pg_temp.chk('009 anon has no color_hex privilege (categories, tags)', null, null,
    $q$select count(*) from unnest(array['categories','tags']) t, unnest(array['SELECT','INSERT','UPDATE','REFERENCES']) p
       where has_column_privilege('anon', 'public.' || t, 'color_hex', p)$q$, 'zero');
  perform pg_temp.chk('009 authenticated has insert+update on color_hex (categories, tags): 4 of 4', null, null,
    $q$select 4 - count(*) from unnest(array['categories','tags']) t, unnest(array['INSERT','UPDATE']) p
       where has_column_privilege('authenticated', 'public.' || t, 'color_hex', p)$q$, 'zero');
  -- icon: free-form lowercase names (1..48 chars [a-z0-9-])
  foreach rel in array array['shopping-cart', 'badge-dollar-sign', 'a1', repeat('a', 48),
      'utensils','cart','car','zap','heart','bag','sub','terminal','calendar','gift','home','plane','book','coffee','phone','card'] loop
    perform pg_temp.chk('009 owner insert category icon ' || rel, 'authenticated', owner_id,
      format('with i as (insert into categories (name, name_ar, icon, color) values (''ZZTEST ico'', ''ZZTEST ico'', %L, 3) returning 1) select count(*) from i', rel), 'positive');
    perform pg_temp.chk('009 owner update category icon ' || rel, 'authenticated', owner_id,
      format('with u as (update categories set icon = %L where id = ''zz_test_b'' returning 1) select count(*) from u', rel), 'positive');
  end loop;
  foreach rel in array array['Cart', 'my cart', 'my_cart', '', repeat('a', 49), E'cart\n', 'a;b', '<x>'] loop
    perform pg_temp.chk('009 owner insert category bad icon ' || to_json(rel)::text, 'authenticated', owner_id,
      format('with i as (insert into categories (name, name_ar, icon, color) values (''ZZTEST bad'', ''ZZTEST bad'', %L, 3) returning 1) select count(*) from i', rel), 'state:23514');
    perform pg_temp.chk('009 owner update category bad icon ' || to_json(rel)::text, 'authenticated', owner_id,
      format('with u as (update categories set icon = %L where id = ''zz_test_b'' returning 1) select count(*) from u', rel), 'state:23514');
  end loop;
  perform pg_temp.chk('009 owner insert category null icon fails (not null)', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar, icon, color) values ('ZZTEST bad', 'ZZTEST bad', null, 3) returning 1) select count(*) from i$q$, 'state:23502');
  perform pg_temp.chk('009 owner update category null icon fails (not null)', 'authenticated', owner_id,
    $q$with u as (update categories set icon = null where id = 'zz_test_b' returning 1) select count(*) from u$q$, 'state:23502');
  perform pg_temp.chk('009 owner insert category default icon is card', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar, color) values ('ZZTEST dflt', 'ZZTEST dflt', 3) returning icon) select count(*) from i where icon = 'card'$q$, 'positive');
  perform pg_temp.chk('009 icon: only categories_icon_format check on icon (old 16-name check gone)', null, null,
    $q$select count(*) from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attname = 'icon'
       where c.conrelid = 'public.categories'::regclass and c.contype = 'c' and c.conkey = array[a.attnum]
         and c.conname <> 'categories_icon_format'$q$, 'zero');
  perform pg_temp.chk('009 icon: categories_icon_format exists, no old names', null, null,
    $q$select count(*) from pg_constraint c where c.conrelid = 'public.categories'::regclass and c.conname = 'categories_icon_format'
         and pg_get_constraintdef(c.oid) not like '%utensils%'$q$, 'positive');
  perform pg_temp.chk('009 anon has no icon privilege', null, null,
    $q$select count(*) from unnest(array['SELECT','INSERT','UPDATE','REFERENCES']) p where has_column_privilege('anon', 'public.categories', 'icon', p)$q$, 'zero');
  for i in 1 .. array_length(w, 1) loop
    perform pg_temp.chk('anon ' || wn[i], 'anon', null, w[i], 'denied');
    perform pg_temp.chk('non-owner ' || wn[i], 'authenticated', other_id, w[i], 'zero_or_denied');
  end loop;


  -- D3c. 010: merchant name, domain, logo. Real merchants' domains are cleared in this transaction only
  -- (rolled back) so the 100-row cap of merchant_logo_todo cannot hide test rows.
  update merchants set app_domain = null where id not like 'ZZTEST%';
  insert into merchants (id, display_name) select 'ZZTEST LOGO ' || g, 'ZZTEST LOGO ' || g from generate_series(1, 5) g;
  perform pg_temp.chk('owner update merchants.display_name (allowed since 010)', 'authenticated', owner_id,
    $q$with u as (update merchants set display_name = 'x' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update merchants.notes denied', 'authenticated', owner_id,
    $q$with u as (update merchants set notes = 'x' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('010 owner update display_name and app_domain', 'authenticated', owner_id,
    $q$with u as (update merchants set display_name = 'ZZTEST name', app_domain = 'example.com' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('010 owner update logo_data denied', 'authenticated', owner_id,
    $q$with u as (update merchants set logo_data = 'data:image/png;base64,AAAA' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('010 owner update logo_checked_at denied', 'authenticated', owner_id,
    $q$with u as (update merchants set logo_checked_at = now() where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'denied');
  foreach rel in array array['', '   ', ' x', repeat('a', 81), E'a\nb', E'a\tb'] loop
    perform pg_temp.chk('010 owner bad display_name ' || to_json(left(rel, 12))::text || ' len ' || length(rel), 'authenticated', owner_id,
      format('with u as (update merchants set display_name = %L where id = ''ZZTEST SHOP 1'' returning 1) select count(*) from u', rel), 'state:23514');
  end loop;
  foreach rel in array array[repeat('a', 80), 'اسم عربي', null] loop
    perform pg_temp.chk('010 owner good display_name len ' || coalesce(length(rel)::text, 'null'), 'authenticated', owner_id,
      format('with u as (update merchants set display_name = %L where id = ''ZZTEST SHOP 1'' returning 1) select count(*) from u', rel), 'positive');
  end loop;
  foreach rel in array array['Example.com', 'https://example.com', 'example.com/x', 'example.com:443', 'example.com.', 'example',
                             '1.2.3.4', 'exa mple.com', E'example.com\n', repeat('a.', 125) || 'cccc'] loop
    perform pg_temp.chk('010 owner bad app_domain ' || to_json(left(rel, 24))::text || ' len ' || length(rel), 'authenticated', owner_id,
      format('with u as (update merchants set app_domain = %L where id = ''ZZTEST SHOP 1'' returning 1) select count(*) from u', rel), 'state:23514');
  end loop;
  foreach rel in array array['example.com', 'app.example.co.uk', 'x-y.io', null] loop
    perform pg_temp.chk('010 owner good app_domain ' || coalesce(rel, 'null'), 'authenticated', owner_id,
      format('with u as (update merchants set app_domain = %L where id = ''ZZTEST SHOP 1'' returning 1) select count(*) from u', rel), 'positive');
  end loop;

  -- trigger: only a changed app_domain clears the logo
  update merchants set app_domain = 'one.example.com' where id = 'ZZTEST LOGO 1';
  update merchants set logo_data = 'data:image/png;base64,iVBORw0KGgo=', logo_checked_at = now() where id = 'ZZTEST LOGO 1';
  perform pg_temp.chk('010 owner display_name change keeps logo', 'authenticated', owner_id,
    $q$with u as (update merchants set display_name = 'ZZTEST kept' where id = 'ZZTEST LOGO 1' returning logo_data, logo_checked_at)
       select count(*) from u where logo_data is not null and logo_checked_at is not null$q$, 'positive');
  perform pg_temp.chk('010 owner category change keeps logo, category_source manual', 'authenticated', owner_id,
    $q$with u as (update merchants set category_id = 'zz_test_a' where id = 'ZZTEST LOGO 1' returning logo_data, category_source)
       select count(*) from u where logo_data is not null and category_source = 'manual'$q$, 'positive');
  perform pg_temp.chk('010 owner same app_domain keeps logo', 'authenticated', owner_id,
    $q$with u as (update merchants set app_domain = 'one.example.com' where id = 'ZZTEST LOGO 1' returning logo_data)
       select count(*) from u where logo_data is not null$q$, 'positive');
  perform pg_temp.chk('010 owner new app_domain clears logo and logo_checked_at', 'authenticated', owner_id,
    $q$with u as (update merchants set app_domain = 'two.example.com' where id = 'ZZTEST LOGO 1' returning logo_data, logo_checked_at)
       select count(*) from u where logo_data is null and logo_checked_at is null$q$, 'positive');

  -- RPC grants and tokens
  perform pg_temp.chk('010 authenticated no execute on merchant_logo_todo / set_merchant_logos', null, null,
    $q$select (has_function_privilege('authenticated', 'public.merchant_logo_todo(text)', 'execute')
            or has_function_privilege('authenticated', 'public.set_merchant_logos(jsonb)', 'execute'))::int$q$, 'zero');
  perform pg_temp.chk('010 anon can execute both logo RPCs (token-gated)', null, null,
    $q$select (has_function_privilege('anon', 'public.merchant_logo_todo(text)', 'execute')
            and has_function_privilege('anon', 'public.set_merchant_logos(jsonb)', 'execute'))::int$q$, 'positive');
  perform pg_temp.chk('010 owner execute merchant_logo_todo denied', 'authenticated', owner_id,
    $q$select count(*) from public.merchant_logo_todo('zztest-token-not-real')$q$, 'denied');
  foreach rel in array array['zztest-wrong', '', null] loop
    perform pg_temp.chk('010 merchant_logo_todo token ' || coalesce(to_json(rel)::text, 'missing') || ' raises', 'anon', null,
      format('select count(*) from public.merchant_logo_todo(%L)', rel), 'raises');
  end loop;
  foreach rel in array array['{"token":"zztest-wrong","logos":[]}', '{"token":"","logos":[]}', '{"logos":[]}'] loop
    perform pg_temp.chk('010 set_merchant_logos ' || rel || ' raises', 'anon', null,
      format('select (public.set_merchant_logos(%L::jsonb)->>''saved'')::int', rel), 'raises');
  end loop;

  -- merchant_logo_todo: domain, no logo, not checked in 30 days
  update merchants set app_domain = null where id like 'ZZTEST%';
  update merchants set app_domain = 'two.example.com' where id = 'ZZTEST LOGO 2';
  update merchants set app_domain = 'three.example.com' where id = 'ZZTEST LOGO 3';
  update merchants set logo_checked_at = now() - interval '1 day' where id = 'ZZTEST LOGO 3';
  update merchants set app_domain = 'four.example.com' where id = 'ZZTEST LOGO 4';
  update merchants set logo_checked_at = now() - interval '31 days' where id = 'ZZTEST LOGO 4';
  update merchants set app_domain = 'five.example.com' where id = 'ZZTEST LOGO 5';
  update merchants set logo_data = 'data:image/png;base64,iVBORw0KGgo=' where id = 'ZZTEST LOGO 5';
  perform pg_temp.chk('010 todo returns exactly never-tried and 31-day-old merchants with domain, no logo', 'anon', null,
    $q$select (count(*) = 2 and count(*) filter (where (merchant_id, app_domain) in
        (('ZZTEST LOGO 2', 'two.example.com'), ('ZZTEST LOGO 4', 'four.example.com'))) = 2)::int
       from public.merchant_logo_todo('zztest-token-not-real') where merchant_id like 'ZZTEST%'$q$, 'positive');
  insert into merchants (id, display_name, app_domain)
    select 'ZZTEST BULK ' || g, 'ZZTEST BULK ' || g, 'b' || g || '.example.com' from generate_series(1, 101) g;
  perform pg_temp.chk('010 todo returns at most 100 rows', 'anon', null,
    $q$select (count(*) = 100)::int from public.merchant_logo_todo('zztest-token-not-real')$q$, 'positive');
  delete from merchants where id like 'ZZTEST BULK %';

  -- set_merchant_logos (anon + token); PNG sample is a made-up string that only has to match the pattern
  perform pg_temp.chk('010 set logos: valid png saved', 'anon', null,
    $q$select (public.set_merchant_logos('{"token":"zztest-token-not-real","logos":[{"merchant_id":"ZZTEST LOGO 2","app_domain":"two.example.com","logo_data":"data:image/png;base64,iVBORw0KGgo="}]}'::jsonb)
       = '{"saved":1,"empty":0,"skipped":0}'::jsonb)::int$q$, 'positive');
  perform pg_temp.chk('010 set logos: stored png and checked_at', null, null,
    $q$select count(*) from merchants where id = 'ZZTEST LOGO 2' and logo_data = 'data:image/png;base64,iVBORw0KGgo=' and logo_checked_at is not null$q$, 'positive');
  perform pg_temp.chk('010 set logos: null = tried (empty), checked_at refreshed', 'anon', null,
    $q$select (public.set_merchant_logos('{"token":"zztest-token-not-real","logos":[{"merchant_id":"ZZTEST LOGO 4","app_domain":"four.example.com","logo_data":null}]}'::jsonb)
       = '{"saved":0,"empty":1,"skipped":0}'::jsonb)::int$q$, 'positive');
  perform pg_temp.chk('010 set logos: tried merchant has no logo and is no longer todo', null, null,
    $q$select count(*) from merchants where id = 'ZZTEST LOGO 4' and logo_data is null and logo_checked_at = now()$q$, 'positive');
  foreach rel in array array['data:image/svg+xml;base64,PHN2Zz4=', 'data:text/html;base64,PGh0bWw+', 'data:image/png;base64,not base64!',
                             'data:image/png;base64,' || repeat('A', 27979)] loop
    perform pg_temp.chk('010 set logos: skips ' || left(rel, 26) || ' len ' || length(rel), 'anon', null,
      format($q$select (public.set_merchant_logos(jsonb_build_object('token', 'zztest-token-not-real', 'logos', jsonb_build_array(
         jsonb_build_object('merchant_id', 'ZZTEST LOGO 3', 'app_domain', 'three.example.com', 'logo_data', %L::text))))
         = '{"saved":0,"empty":0,"skipped":1}'::jsonb)::int$q$, rel), 'positive');
  end loop;
  perform pg_temp.chk('010 set logos: skipped entries left merchant untouched', null, null,
    $q$select count(*) from merchants where id = 'ZZTEST LOGO 3' and logo_data is null and logo_checked_at = now() - interval '1 day'$q$, 'positive');
  perform pg_temp.chk('010 set logos: changed domain and unknown id are skipped, junk entries skipped', 'anon', null,
    $q$select (public.set_merchant_logos('{"token":"zztest-token-not-real","logos":[
         {"merchant_id":"ZZTEST LOGO 3","app_domain":"old.example.com","logo_data":"data:image/png;base64,iVBORw0KGgo="},
         {"merchant_id":"ZZTEST NO SUCH","app_domain":"three.example.com","logo_data":null},
         {"app_domain":"three.example.com","logo_data":null}, 5]}'::jsonb)
       = '{"saved":0,"empty":0,"skipped":4}'::jsonb)::int$q$, 'positive');
  perform pg_temp.chk('010 set logos: stale-domain entry did not write', null, null,
    $q$select count(*) from merchants where id = 'ZZTEST LOGO 3' and logo_data is null and logo_checked_at = now() - interval '1 day'$q$, 'positive');
  perform pg_temp.chk('010 set logos: 28000-char png stored (limit)', 'anon', null,
    $q$select (public.set_merchant_logos(jsonb_build_object('token', 'zztest-token-not-real', 'logos', jsonb_build_array(
       jsonb_build_object('merchant_id', 'ZZTEST LOGO 3', 'app_domain', 'three.example.com', 'logo_data', 'data:image/png;base64,' || repeat('A', 27978)))))
       = '{"saved":1,"empty":0,"skipped":0}'::jsonb)::int$q$, 'positive');
  perform pg_temp.chk('010 set logos: 100 entries ok (all skipped)', 'anon', null,
    $q$select (public.set_merchant_logos(jsonb_build_object('token', 'zztest-token-not-real', 'logos',
       (select jsonb_agg('{"merchant_id":"ZZTEST NO SUCH","app_domain":"x.com","logo_data":null}'::jsonb) from generate_series(1, 100))))->>'skipped')::int$q$, 'positive');
  perform pg_temp.chk('010 set logos: 101 entries raises', 'anon', null,
    $q$select (public.set_merchant_logos(jsonb_build_object('token', 'zztest-token-not-real', 'logos',
       (select jsonb_agg('{"merchant_id":"ZZTEST NO SUCH","app_domain":"x.com","logo_data":null}'::jsonb) from generate_series(1, 101))))->>'skipped')::int$q$, 'raises');
end $$;

-- ---------- report ----------
do $$
declare v_total int; v_fail int; v_report text;
begin
  select count(*), count(*) filter (where result <> 'PASS'),
         string_agg(format('%s %s %s', n, result, check_name)
                    || case when result <> 'PASS' then ' -- ' || detail else '' end, E'\n' order by n)
    into v_total, v_fail, v_report from rls_results;
  if v_total = 0 then
    raise exception 'RLS_CHECK: no checks ran';
  end if;
  if v_fail > 0 or current_setting('live_check.always_report', true) = 'on' then
    raise exception E'RLS_CHECK REPORT: % of % PASS, % FAIL (transaction aborted, nothing saved)\n%\n%',
      v_total - v_fail, v_total, v_fail, current_setting('live_check.applied', true), v_report;
  end if;
  raise notice 'RLS_CHECK: all % checks PASS (%)', v_total, current_setting('live_check.applied', true);
end $$;

rollback;
