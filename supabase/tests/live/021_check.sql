-- Live check for migration 021 (owner-owned subscription_links), task 191.
-- Needs 001..020 live (guard below; 021 itself only uses 001 merchants, 003 is_owner(), 006 touch_updated_at()).
-- 021 is embedded verbatim and skipped when already live (subscription_links exists); check_embed.py proves
-- it is byte-identical: python3 -I supabase/tests/live/check_embed.py 021_check.sql 021_subscription_links.sql
-- ONE transaction, never commits: the first failed assertion raises '021 FAIL: <name> ...'; a clean run ends with
-- the deliberate error '021 PASS: N assertions, 0 FAIL' and `rollback;`. Send as ONE execute_sql query.
-- Only made-up data: ZZTEST ids and names, example.com domains. owner = 00..a001, non-owner = 00..b002.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'bank_values')
     or to_regprocedure('public.touch_updated_at()') is null or to_regprocedure('public.is_owner()') is null then
    raise exception 'live guard: 001-020 are not live (020 bank_values, 006 touch_updated_at or 003 is_owner missing); apply them first';
  end if;
end $g$;
do $mig$ begin
  if to_regclass('public.subscription_links') is not null then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 021:live', true); return; end if;
  execute $sql021$
-- 021: owner-owned subscription links: the owner's name, plan, price, cycle and next renewal for a
-- detected subscription, or for an App Store subscription that has no SMS charge yet.
-- NOT APPLIED by the task that wrote it (191). Task 193 applies it, after 020, with the owner's go-ahead.
--
-- Why a new table and not columns on subscriptions:
--   * ingest() deletes and rebuilds subscriptions on every sync (001), so owner data there would be lost.
--   * Every App Store charge has the same merchant (the Apple bill descriptor); the Mac sync splits it
--     into one subscriptions row per amount. So a link matches a subscriptions row on
--     (merchant_id, currency, amount), not on the merchant alone.
--     shortcut: a price change stops the match until the link amount is updated; upgrade to a price
--     history only if this happens often.
--   * merchant_id null = an App Store subscription with no SMS yet (shown from the link alone).
--
-- Columns: id; merchant_id (FK merchants, nullable); currency (3 upper letters); amount (> 0, the
-- current price); name (1..80, trimmed, no control chars); plan (same rule, optional); cycle (fixed
-- list, optional: null = use the detected cycle); next_renewal (optional); app_domain (same check as
-- 010, optional, for the logo); note (optional, at most 500 chars); updated_at (trigger-kept).
-- One link per detected subscription: unique (merchant_id, currency, amount) where merchant_id is not null.
--
-- RLS on, owner-only select/insert/update/delete via (select public.is_owner()).
-- Column grants: select, delete; insert and update only on the owner-editable columns (not id,
-- not updated_at). Nothing granted to anon. ingest() and the sync token RPCs are not changed.
-- Manual steps: none.

create table public.subscription_links (
  id           bigint generated always as identity primary key,
  merchant_id  text references public.merchants(id),
  currency     text not null check (currency ~ '^[A-Z]{3}$'),
  amount       numeric(14,2) not null check (amount > 0),
  name         text not null check (char_length(name) between 1 and 80
                                    and name = btrim(name) and name !~ '[[:cntrl:]]'),
  plan         text check (plan is null or (char_length(plan) between 1 and 80
                                    and plan = btrim(plan) and plan !~ '[[:cntrl:]]')),
  cycle        text check (cycle is null or cycle in ('Weekly','Monthly','Quarterly','Half-yearly','Yearly')),
  next_renewal date,
  app_domain   text check (app_domain is null
                           or (char_length(app_domain) <= 253
                               and app_domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$')),
  note         text check (note is null or char_length(note) <= 500),
  updated_at   timestamptz not null default now()
);

create unique index subscription_links_match on public.subscription_links (merchant_id, currency, amount)
  where merchant_id is not null;

alter table public.subscription_links enable row level security;

revoke all on public.subscription_links from anon, authenticated;  -- 003 default privileges already do this; explicit for clarity
grant select, delete on public.subscription_links to authenticated;
grant insert (merchant_id, currency, amount, name, plan, cycle, next_renewal, app_domain, note)
  on public.subscription_links to authenticated;
grant update (merchant_id, currency, amount, name, plan, cycle, next_renewal, app_domain, note)
  on public.subscription_links to authenticated;

create policy owner_select on public.subscription_links for select to authenticated
  using ((select public.is_owner()));
create policy owner_insert on public.subscription_links for insert to authenticated
  with check ((select public.is_owner()));
create policy owner_update on public.subscription_links for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_delete on public.subscription_links for delete to authenticated
  using ((select public.is_owner()));

-- updated_at is not in the update grant; touch_updated_at() is from 006.
create trigger subscription_links_touch before update on public.subscription_links
  for each row execute function public.touch_updated_at();
$sql021$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 021:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
insert into merchants (id) values ('ZZTEST SUB SHOP'), ('ZZTEST SUB SHOP 2');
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
-- o / x / a: run as owner / authenticated non-owner / anon; s: session role
create function pg_temp.o(p_sql text) returns text language sql as $f$ select pg_temp.run('authenticated', '00000000-0000-4000-8000-00000000a001', p_sql) $f$;
create function pg_temp.x(p_sql text) returns text language sql as $f$ select pg_temp.run('authenticated', '00000000-0000-4000-8000-00000000b002', p_sql) $f$;
create function pg_temp.a(p_sql text) returns text language sql as $f$ select pg_temp.run('anon', null, p_sql) $f$;
create function pg_temp.s(p_sql text) returns text language sql as $f$ select pg_temp.run(null, null, p_sql) $f$;
-- ins: insert one link with the given column list and values, return the row count
create function pg_temp.ins(cols text, vals text) returns text language sql as $f$
  select format('with r as (insert into public.subscription_links (%s) values (%s) returning 1) select count(*) from r', cols, vals) $f$;
create function pg_temp.upd(setc text) returns text language sql as $f$
  select format('with r as (update public.subscription_links set %s where name = ''ZZTEST Sub A'' returning 1) select count(*) from r', setc) $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '021 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- starts: the result starts with the prefix (e.g. 'ERR:23514' for a check violation)
create function pg_temp.starts(p_name text, p_got text, p_prefix text) returns void language plpgsql as $f$
begin
  if p_got is null or left(p_got, length(p_prefix)) <> p_prefix then raise exception '021 FAIL: % (got %, want %...)', p_name, p_got, p_prefix; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;

do $$
declare
  c constant text := 'merchant_id, currency, amount, name';
begin
  -- ===== owner: insert, read, update, delete =====
  perform pg_temp.eq('owner inserts a detected-subscription link (all editable columns)', pg_temp.o(pg_temp.ins(
    'merchant_id, currency, amount, name, plan, cycle, next_renewal, app_domain, note',
    $v$'ZZTEST SUB SHOP', 'USD', 9.99, 'ZZTEST Sub A', 'ZZTEST Plan', 'Monthly', '2000-02-01', 'example.com', 'ZZTEST note'$v$)), '1');
  perform pg_temp.eq('owner inserts an App Store link with no merchant', pg_temp.o(pg_temp.ins('currency, amount, name, cycle', $v$'USD', 4.99, 'ZZTEST Sub B', 'Yearly'$v$)), '1');
  perform pg_temp.eq('two App Store links with the same price are allowed (merchant null)', pg_temp.o(pg_temp.ins('currency, amount, name', $v$'USD', 4.99, 'ZZTEST Sub C'$v$)), '1');
  perform pg_temp.eq('owner reads the links', pg_temp.o('select count(*) from public.subscription_links where name like ''ZZTEST Sub %'''), '3');
  perform pg_temp.eq('new row: id and updated_at filled', pg_temp.s('select (id is not null and updated_at is not null)::text from public.subscription_links where name = ''ZZTEST Sub A'''), 'true');
  update public.subscription_links set updated_at = '2000-01-01' where name = 'ZZTEST Sub A';
  perform pg_temp.eq('touch trigger: an old updated_at written on update is replaced by now()',
    pg_temp.s('select (updated_at = now())::text from public.subscription_links where name = ''ZZTEST Sub A'''), 'true');
  perform pg_temp.eq('owner updates every editable column', pg_temp.o(pg_temp.upd(
    $s$merchant_id = 'ZZTEST SUB SHOP 2', currency = 'EUR', amount = 12.50, plan = 'ZZTEST Plan 2', cycle = 'Quarterly', next_renewal = '2000-03-01', app_domain = 'sub.example.com', note = null$s$)), '1');
  perform pg_temp.eq('owner renames the link', pg_temp.run('authenticated', '00000000-0000-4000-8000-00000000a001',
    'with r as (update public.subscription_links set name = ''ZZTEST Sub A2'' where name = ''ZZTEST Sub A'' returning 1) select count(*) from r'), '1');
  perform pg_temp.eq('edits stored', pg_temp.s(
    $q$select (merchant_id = 'ZZTEST SUB SHOP 2' and currency = 'EUR' and amount = 12.50 and cycle = 'Quarterly' and note is null)::text from public.subscription_links where name = 'ZZTEST Sub A2'$q$), 'true');
  update public.subscription_links set name = 'ZZTEST Sub A' where name = 'ZZTEST Sub A2';

  -- ===== owner: ungranted columns =====
  perform pg_temp.starts('owner cannot update id', pg_temp.o(pg_temp.upd('id = default')), 'ERR:42501');
  perform pg_temp.starts('owner cannot update updated_at', pg_temp.o(pg_temp.upd($s$updated_at = '2000-01-01'$s$)), 'ERR:42501');
  perform pg_temp.starts('owner cannot insert updated_at', pg_temp.o(pg_temp.ins(c || ', updated_at', $v$null, 'USD', 1, 'ZZTEST x', '2000-01-01'$v$)), 'ERR:42501');

  -- ===== checks (as owner, so they bind the web and MCP writes) =====
  perform pg_temp.starts('unique: second link for the same merchant, currency and amount', pg_temp.o(pg_temp.ins(c, $v$'ZZTEST SUB SHOP 2', 'EUR', 12.50, 'ZZTEST dup'$v$)), 'ERR:23505');
  perform pg_temp.eq('same merchant, other amount is fine', pg_temp.o(pg_temp.ins(c, $v$'ZZTEST SUB SHOP 2', 'EUR', 13.00, 'ZZTEST Sub D'$v$)), '1');
  perform pg_temp.starts('unknown merchant refused (FK)', pg_temp.o(pg_temp.ins(c, $v$'ZZTEST NO SUCH MERCHANT', 'USD', 1, 'ZZTEST x'$v$)), 'ERR:23503');
  perform pg_temp.starts('empty name refused', pg_temp.o(pg_temp.ins(c, $v$null, 'USD', 1, ''$v$)), 'ERR:23514');
  perform pg_temp.starts('null name refused', pg_temp.o(pg_temp.ins(c, $v$null, 'USD', 1, null$v$)), 'ERR:23502');
  perform pg_temp.starts('81-char name refused', pg_temp.o(pg_temp.ins(c, format('null, %L, 1, %L', 'USD', repeat('x', 81)))), 'ERR:23514');
  perform pg_temp.eq('80-char name accepted', pg_temp.o(pg_temp.ins(c, format('null, %L, 1, %L', 'USD', repeat('z', 80)))), '1');
  perform pg_temp.starts('name with a control char refused', pg_temp.o(pg_temp.ins(c, $v$null, 'USD', 1, E'ZZTEST\nx'$v$)), 'ERR:23514');
  perform pg_temp.starts('untrimmed name refused', pg_temp.o(pg_temp.ins(c, $v$null, 'USD', 1, ' ZZTEST x'$v$)), 'ERR:23514');
  perform pg_temp.starts('empty plan refused', pg_temp.o(pg_temp.ins(c || ', plan', $v$null, 'USD', 1, 'ZZTEST x', ''$v$)), 'ERR:23514');
  perform pg_temp.starts('amount 0 refused', pg_temp.o(pg_temp.ins(c, $v$null, 'USD', 0, 'ZZTEST x'$v$)), 'ERR:23514');
  perform pg_temp.starts('negative amount refused', pg_temp.o(pg_temp.ins(c, $v$null, 'USD', -1, 'ZZTEST x'$v$)), 'ERR:23514');
  perform pg_temp.starts('null amount refused', pg_temp.o(pg_temp.ins(c, $v$null, 'USD', null, 'ZZTEST x'$v$)), 'ERR:23502');
  perform pg_temp.starts('lowercase currency refused', pg_temp.o(pg_temp.ins(c, $v$null, 'usd', 1, 'ZZTEST x'$v$)), 'ERR:23514');
  perform pg_temp.starts('4-letter currency refused', pg_temp.o(pg_temp.ins(c, $v$null, 'USDX', 1, 'ZZTEST x'$v$)), 'ERR:23514');
  perform pg_temp.starts('cycle outside the list refused', pg_temp.o(pg_temp.ins(c || ', cycle', $v$null, 'USD', 1, 'ZZTEST x', 'monthly'$v$)), 'ERR:23514');
  perform pg_temp.eq('every listed cycle accepted', pg_temp.o(
    $q$with r as (insert into public.subscription_links (currency, amount, name, cycle)
       select 'USD', 1, 'ZZTEST cyc ' || c, c from unnest(array['Weekly','Monthly','Quarterly','Half-yearly','Yearly']) c returning 1) select count(*) from r$q$), '5');
  perform pg_temp.starts('domain with a scheme refused', pg_temp.o(pg_temp.ins(c || ', app_domain', $v$null, 'USD', 1, 'ZZTEST x', 'https://example.com'$v$)), 'ERR:23514');
  perform pg_temp.starts('uppercase domain refused', pg_temp.o(pg_temp.ins(c || ', app_domain', $v$null, 'USD', 1, 'ZZTEST x', 'Example.com'$v$)), 'ERR:23514');
  perform pg_temp.starts('IP literal domain refused', pg_temp.o(pg_temp.ins(c || ', app_domain', $v$null, 'USD', 1, 'ZZTEST x', '127.0.0.1'$v$)), 'ERR:23514');
  perform pg_temp.starts('domain with a path refused', pg_temp.o(pg_temp.ins(c || ', app_domain', $v$null, 'USD', 1, 'ZZTEST x', 'example.com/x'$v$)), 'ERR:23514');
  perform pg_temp.starts('501-char note refused', pg_temp.o(pg_temp.ins(c || ', note', format('null, %L, 1, %L, %L', 'USD', 'ZZTEST x', repeat('n', 501)))), 'ERR:23514');

  -- ===== non-owner: sees nothing, changes nothing =====
  perform pg_temp.eq('non-owner reads 0 rows', pg_temp.x('select count(*) from public.subscription_links'), '0');
  perform pg_temp.starts('non-owner insert refused by RLS', pg_temp.x(pg_temp.ins(c, $v$null, 'USD', 1, 'ZZTEST x'$v$)), 'ERR:42501');
  perform pg_temp.eq('non-owner update hits 0 rows', pg_temp.x(pg_temp.upd($s$note = 'ZZTEST hack'$s$)), '0');
  perform pg_temp.eq('non-owner delete hits 0 rows', pg_temp.x('with r as (delete from public.subscription_links returning 1) select count(*) from r'), '0');

  -- ===== anon: no grant at all =====
  perform pg_temp.starts('anon select denied', pg_temp.a('select count(*) from public.subscription_links'), 'ERR:42501');
  perform pg_temp.starts('anon insert denied', pg_temp.a(pg_temp.ins(c, $v$null, 'USD', 1, 'ZZTEST x'$v$)), 'ERR:42501');
  perform pg_temp.starts('anon update denied', pg_temp.a(pg_temp.upd($s$note = 'x'$s$)), 'ERR:42501');
  perform pg_temp.starts('anon delete denied', pg_temp.a('with r as (delete from public.subscription_links returning 1) select count(*) from r'), 'ERR:42501');
  perform pg_temp.eq('anon has no table grant', pg_temp.s($q$select count(*) from information_schema.role_table_grants where table_name = 'subscription_links' and grantee = 'anon'$q$), '0');
  perform pg_temp.eq('anon has no column grant', pg_temp.s($q$select count(*) from information_schema.column_privileges where table_name = 'subscription_links' and grantee = 'anon'$q$), '0');
  perform pg_temp.eq('authenticated has no insert/update on id or updated_at', pg_temp.s(
    $q$select count(*) from information_schema.column_privileges where table_name = 'subscription_links' and grantee = 'authenticated'
       and privilege_type in ('INSERT','UPDATE') and column_name in ('id','updated_at')$q$), '0');
  perform pg_temp.eq('RLS on with 4 owner policies', pg_temp.s(
    $q$select (c.relrowsecurity and (select count(*) from pg_policies p where p.tablename = 'subscription_links' and p.roles = '{authenticated}' and p.qual is distinct from 'true') = 4)::text
       from pg_class c where c.oid = 'public.subscription_links'::regclass$q$), 'true');

  -- ===== owner delete; rows unrelated to the fixtures untouched =====
  perform pg_temp.eq('owner deletes a link', pg_temp.o('with r as (delete from public.subscription_links where name = ''ZZTEST Sub C'' returning 1) select count(*) from r'), '1');
  perform pg_temp.eq('only made-up rows were touched', pg_temp.s($q$select count(*) from public.subscription_links where name not like 'ZZTEST%' and name !~ '^z{80}$' and updated_at >= now()$q$), '0');

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '021 PASS: % assertions, 0 FAIL (%)', current_setting('live_check.n', true), current_setting('live_check.applied', true);
end $$;
rollback;
