-- RLS / grants check for migration 003_owner_rls.sql.
-- Runs on the live DB inside ONE transaction and never commits: everything is rolled back
-- (or aborted by the final report). Send the whole file as one query (Supabase MCP execute_sql).
--
-- How results come back:
--   * every check is recorded in temp table rls_results and also sent as RAISE NOTICE;
--   * a SELECT of rls_results runs before the end (visible if the client returns all result sets);
--   * the last DO block RAISES AN EXCEPTION carrying the full report when any check fails, or always
--     while rls_check.always_report = 'on' (default below). Errors are always shown by execute_sql,
--     and an aborted transaction saves nothing. Set it to 'off' to get "clean run = all pass".
--
-- Only made-up data: ids start with ZZTEST / zztest / zz_test, uuids are fake, token is fake.
-- The real owner_uid and ingest_token rows in private.config are overwritten inside the
-- transaction only and restored by rollback; they are never selected or printed.

begin;

select set_config('rls_check.always_report', 'on', true);

-- ---------- 1. migration 003 ----------
-- Copy of supabase/migrations/003_owner_rls.sql (statements verbatim, header comment dropped).
-- Keep in sync by hand. Skipped when 003 is already live (is_owner() exists), so the script
-- tests the applied state after apply_migration.
do $mig$
begin
  if to_regprocedure('public.is_owner()') is not null then
    raise notice 'migration 003: already applied, testing live state';
    return;
  end if;
  raise notice 'migration 003: not live, applying inside this transaction';
  execute $sql03$
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    auth.uid()::text = (select value from private.config where key = 'owner_uid'),
    false);
$$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

revoke all on all tables in schema public from anon, authenticated;   -- tables and views
revoke all on all sequences in schema public from anon, authenticated;
-- Future objects: later migrations must grant explicitly.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;
alter default privileges for role postgres revoke execute on functions from public;  -- PUBLIC's execute is a global default; a per-schema revoke cannot remove it

grant select on categories, rules, accounts, merchants, raw_sms, transactions, subscriptions
  to authenticated;
grant select on v_transactions, v_spending, v_monthly_summary, v_monthly_totals, v_review
  to authenticated;

grant update (category_id) on merchants to authenticated;
grant update (category_override, note) on transactions to authenticated;
grant insert (priority, pattern, category_id, note) on rules to authenticated;

create policy owner_select on categories    for select to authenticated using ((select public.is_owner()));
create policy owner_select on rules         for select to authenticated using ((select public.is_owner()));
create policy owner_select on accounts      for select to authenticated using ((select public.is_owner()));
create policy owner_select on merchants     for select to authenticated using ((select public.is_owner()));
create policy owner_select on raw_sms       for select to authenticated using ((select public.is_owner()));
create policy owner_select on transactions  for select to authenticated using ((select public.is_owner()));
create policy owner_select on subscriptions for select to authenticated using ((select public.is_owner()));

create policy owner_update on merchants for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_update on transactions for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

create policy owner_insert on rules for insert to authenticated
  with check ((select public.is_owner()));

alter function rules_changed() security definer;
revoke all on function rules_changed() from public, anon, authenticated;
revoke execute on function merchants_categorise() from public, anon, authenticated;
$sql03$;
end $mig$;

-- ---------- 2. made-up test data (as the session role, i.e. postgres) ----------
insert into private.config (key, value) values
  ('owner_uid',    '00000000-0000-4000-8000-00000000a001'),
  ('ingest_token', 'zztest-token-not-real')
on conflict (key) do update set value = excluded.value;

insert into categories (id, name, type) values
  ('uncategorised', 'Uncategorised', 'expense'),
  ('zz_test_a', 'ZZTEST Category A', 'expense'),
  ('zz_test_b', 'ZZTEST Category B', 'expense')
on conflict (id) do nothing;

insert into accounts (id, bank, type) values ('ZZTEST:0000', 'CIB', 'credit card');
insert into merchants (id, display_name) values ('ZZTEST SHOP 1', 'ZZTEST SHOP 1'), ('ZZTEST SHOP 2', 'ZZTEST SHOP 2');
-- Deterministic start even if a real rule matches the name (changing both columns keeps it non-manual).
update merchants set category_id = 'uncategorised', category_source = 'none' where id like 'ZZTEST SHOP %';
insert into raw_sms (id, received_at, sender, body, parsed) values
  ('zztest-sms-1', '2000-01-15 10:00+00', 'ZZTEST', 'Fake SMS: card charged 100.00 EGP at ZZTEST SHOP 1', true),
  ('zztest-sms-2', '2000-01-16 10:00+00', 'ZZTEST', 'Fake SMS: card charged 50.00 EGP at ZZTEST SHOP 2', true);
insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id, category_override) values
  ('zztest-sms-1', '2000-01-15 10:00+00', 'CIB', 'ZZTEST:0000', 'charge', 'EGP', 100.00, 'ZZTEST SHOP 1', 'zz_test_a'),
  ('zztest-sms-2', '2000-01-16 10:00+00', 'CIB', 'ZZTEST:0000', 'charge', 'EGP', 50.00, 'ZZTEST SHOP 2', null);
insert into subscriptions (id, merchant_id, cycle, per_cycle, currency, amount, monthly_cost, account_id, status, charges)
  values ('zztest-sub-1', 'ZZTEST SHOP 1', 'month', 1, 'EGP', 100.00, 100.00, 'ZZTEST:0000', 'active', 2);

-- objects created after 003 (as postgres) must not be reachable by anon/authenticated
create table public.zztest_newtable (id int);
create function public.zztest_newfn() returns int language sql as 'select 1';

-- ---------- 3. check harness ----------
create temp table rls_results (n serial, check_name text, result text, detail text);

-- p_role: 'anon' | 'authenticated' | null (stay session role). p_sql must return one number.
-- p_expect: positive (no error, > 0) | zero (no error, = 0) | zero_or_denied | denied (42501) | error (any).
create function pg_temp.chk(p_name text, p_role text, p_uid text, p_sql text, p_expect text)
returns void language plpgsql as $f$
declare v_n numeric; v_state text; v_msg text; v_pass boolean;
begin
  if p_role is not null then
    -- function form of SET LOCAL request.jwt.claims / request.jwt.claim.sub / role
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
  perform set_config('role', 'none', true);   -- back to the session role before writing results
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);

  v_pass := case p_expect
    when 'positive'       then v_state is null and v_n > 0
    when 'zero'           then v_state is null and v_n = 0
    when 'zero_or_denied' then v_state = '42501' or (v_state is null and v_n = 0)
    when 'denied'         then v_state = '42501'
    when 'error'          then v_state is not null
  end;
  insert into rls_results (check_name, result, detail) values (p_name,
    case when v_pass then 'PASS' else 'FAIL' end,
    'expect ' || p_expect || case when v_pass then '' when v_state is not null
      then format('; got error %s: %s', v_state, v_msg) else format('; got %s', v_n) end);
  raise notice '% % (%)', case when v_pass then 'PASS' else 'FAIL' end, p_name, p_expect;
end $f$;

-- ---------- 4. checks ----------
do $$
declare
  owner_id constant text := '00000000-0000-4000-8000-00000000a001';
  other_id constant text := '00000000-0000-4000-8000-00000000b002';
  rel text;
  rels constant text[] := array['categories','rules','accounts','merchants','raw_sms','transactions',
    'subscriptions','v_transactions','v_spending','v_monthly_summary','v_monthly_totals','v_review'];
  tbl_key constant text[][] := array[  -- table, where-clause matching only test data
    ['categories','id = ''zz_test_a'''], ['rules','pattern = ''ZZTEST SHOP'''],
    ['accounts','id = ''ZZTEST:0000'''], ['merchants','id = ''ZZTEST SHOP 1'''],
    ['raw_sms','id = ''zztest-sms-1'''], ['transactions','id = ''zztest-sms-1'''],
    ['subscriptions','id = ''zztest-sub-1''']];
  i int;
begin
  -- A. anon reads nothing, writes nothing
  foreach rel in array rels loop
    perform pg_temp.chk('anon select ' || rel, 'anon', null, format('select count(*) from public.%I', rel), 'zero_or_denied');
  end loop;
  perform pg_temp.chk('anon insert rules', 'anon', null,
    $q$with i as (insert into rules (priority, pattern, category_id) values (1, 'ZZTEST X', 'zz_test_a') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('anon update merchants', 'anon', null,
    $q$with u as (update merchants set category_id = 'zz_test_b' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'zero_or_denied');
  perform pg_temp.chk('anon update transactions', 'anon', null,
    $q$with u as (update transactions set note = 'x' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'zero_or_denied');
  perform pg_temp.chk('anon delete transactions', 'anon', null,
    $q$with d as (delete from transactions where id = 'zztest-sms-1' returning 1) select count(*) from d$q$, 'zero_or_denied');
  perform pg_temp.chk('anon execute is_owner()', 'anon', null, 'select public.is_owner()::int', 'denied');
  perform pg_temp.chk('anon execute reapply_rules()', 'anon', null, 'select public.reapply_rules()', 'denied');
  perform pg_temp.chk('anon execute rule_category()', 'anon', null, $q$select length(public.rule_category('ZZTEST SHOP 1'))$q$, 'denied');

  -- A2. objects created later get no anon/authenticated grants (default privileges)
  perform pg_temp.chk('anon select new table denied', 'anon', null, 'select count(*) from public.zztest_newtable', 'denied');
  perform pg_temp.chk('owner select new table denied', 'authenticated', owner_id, 'select count(*) from public.zztest_newtable', 'denied');
  perform pg_temp.chk('anon execute new function denied', 'anon', null, 'select public.zztest_newfn()', 'denied');
  perform pg_temp.chk('owner execute new function denied', 'authenticated', owner_id, 'select public.zztest_newfn()', 'denied');
  perform pg_temp.chk('anon no execute on merchants_categorise()', null, null,
    $q$select has_function_privilege('anon', 'public.merchants_categorise()', 'execute')::int$q$, 'zero');
  perform pg_temp.chk('authenticated no execute on merchants_categorise()', null, null,
    $q$select has_function_privilege('authenticated', 'public.merchants_categorise()', 'execute')::int$q$, 'zero');

  -- B. authenticated non-owner reads nothing, writes nothing
  perform pg_temp.chk('non-owner is_owner() is false', 'authenticated', other_id, 'select public.is_owner()::int', 'zero');
  foreach rel in array rels loop
    perform pg_temp.chk('non-owner select ' || rel, 'authenticated', other_id, format('select count(*) from public.%I', rel), 'zero_or_denied');
  end loop;
  perform pg_temp.chk('non-owner update merchants.category_id (0 rows)', 'authenticated', other_id,
    $q$with u as (update merchants set category_id = 'zz_test_b' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'zero_or_denied');
  perform pg_temp.chk('non-owner update transactions.note (0 rows)', 'authenticated', other_id,
    $q$with u as (update transactions set note = 'x' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'zero_or_denied');
  perform pg_temp.chk('non-owner insert rules fails', 'authenticated', other_id,
    $q$with i as (insert into rules (priority, pattern, category_id) values (1, 'ZZTEST X', 'zz_test_a') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('non-owner delete transactions', 'authenticated', other_id,
    $q$with d as (delete from transactions where id = 'zztest-sms-1' returning 1) select count(*) from d$q$, 'zero_or_denied');
  perform pg_temp.chk('authenticated without sub reads nothing', 'authenticated', null, 'select count(*) from public.transactions', 'zero_or_denied');

  -- C. owner reads all 7 tables and 5 views (test data guarantees rows in each)
  perform pg_temp.chk('owner is_owner() is true', 'authenticated', owner_id, 'select public.is_owner()::int', 'positive');
  foreach rel in array rels loop
    perform pg_temp.chk('owner select ' || rel, 'authenticated', owner_id, format('select count(*) from public.%I', rel), 'positive');
  end loop;

  -- D. owner column-limited writes
  perform pg_temp.chk('owner update merchants.category_id -> category_source manual', 'authenticated', owner_id,
    $q$with u as (update merchants set category_id = 'zz_test_a' where id = 'ZZTEST SHOP 2' returning category_source)
       select count(*) from u where category_source = 'manual'$q$, 'positive');
  perform pg_temp.chk('owner update merchants.display_name denied', 'authenticated', owner_id,
    $q$with u as (update merchants set display_name = 'x' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update merchants.category_source denied', 'authenticated', owner_id,
    $q$with u as (update merchants set category_source = 'none' where id = 'ZZTEST SHOP 2' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update merchants.notes denied', 'authenticated', owner_id,
    $q$with u as (update merchants set notes = 'x' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update merchants.id denied', 'authenticated', owner_id,
    $q$with u as (update merchants set id = 'ZZTEST SHOP 9' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update transactions.category_override', 'authenticated', owner_id,
    $q$with u as (update transactions set category_override = 'zz_test_b' where id = 'zztest-sms-2' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update transactions.note', 'authenticated', owner_id,
    $q$with u as (update transactions set note = 'zztest note' where id = 'zztest-sms-2' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update transactions.amount denied', 'authenticated', owner_id,
    $q$with u as (update transactions set amount = 1.00 where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update transactions.kind denied', 'authenticated', owner_id,
    $q$with u as (update transactions set kind = 'refund' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update transactions.merchant_id denied', 'authenticated', owner_id,
    $q$with u as (update transactions set merchant_id = 'ZZTEST SHOP 2' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update transactions.occurred_at denied', 'authenticated', owner_id,
    $q$with u as (update transactions set occurred_at = now() where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update categories denied', 'authenticated', owner_id,
    $q$with u as (update categories set name = 'x' where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner insert merchants denied', 'authenticated', owner_id,
    $q$with i as (insert into merchants (id) values ('ZZTEST SHOP 8') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('owner insert categories denied', 'authenticated', owner_id,
    $q$with i as (insert into categories (id, name, type) values ('zz_test_x', 'x', 'expense') returning 1) select count(*) from i$q$, 'denied');

  -- E. owner inserts a rule; trigger rules_changed -> reapply_rules runs without permission error
  perform pg_temp.chk('owner insert rule (trigger runs)', 'authenticated', owner_id,
    $q$with i as (insert into rules (priority, pattern, category_id, note) values (-1000, 'ZZTEST SHOP', 'zz_test_b', 'zztest rule') returning 1)
       select count(*) from i$q$, 'positive');
  perform pg_temp.chk('owner insert rule with id column denied', 'authenticated', owner_id,
    $q$with i as (insert into rules (id, priority, pattern, category_id) overriding system value values (-1, 1, 'ZZTEST Y', 'zz_test_b') returning 1)
       select count(*) from i$q$, 'denied');
  perform pg_temp.chk('rule re-categorised non-manual merchant (SHOP 1 -> zz_test_b, rule)', null, null,
    $q$select count(*) from merchants where id = 'ZZTEST SHOP 1' and category_id = 'zz_test_b' and category_source = 'rule'$q$, 'positive');
  perform pg_temp.chk('rule left manual merchant alone (SHOP 2 stays zz_test_a, manual)', null, null,
    $q$select count(*) from merchants where id = 'ZZTEST SHOP 2' and category_id = 'zz_test_a' and category_source = 'manual'$q$, 'positive');

  -- F. owner cannot delete anything
  for i in 1 .. array_length(tbl_key, 1) loop
    perform pg_temp.chk('owner delete ' || tbl_key[i][1] || ' denied', 'authenticated', owner_id,
      format('with d as (delete from public.%I where %s returning 1) select count(*) from d', tbl_key[i][1], tbl_key[i][2]), 'denied');
  end loop;

  -- G. owner cannot call internal or sync functions directly
  perform pg_temp.chk('owner execute reapply_rules() denied', 'authenticated', owner_id, 'select public.reapply_rules()', 'denied');
  perform pg_temp.chk('owner execute rule_category() denied', 'authenticated', owner_id,
    $q$select length(public.rule_category('ZZTEST SHOP 1'))$q$, 'denied');
  perform pg_temp.chk('owner execute ingest() denied', 'authenticated', owner_id,
    $q$select jsonb_typeof(public.ingest('{"token":"zztest-token-not-real"}'::jsonb))::text::int$q$, 'denied');
  perform pg_temp.chk('owner execute merchant_categories() denied', 'authenticated', owner_id,
    $q$select count(*) from public.merchant_categories('zztest-token-not-real')$q$, 'denied');
  perform pg_temp.chk('owner execute rules_changed() denied', 'authenticated', owner_id,
    $q$select count(*) from (select public.rules_changed()) x$q$, 'error');

  -- H. Mac sync path: anon key, rpc ingest {p: {...}} and merchant_categories {token}, as in mac-sync/sync.py
  perform pg_temp.chk('anon ingest with bad token raises', 'anon', null,
    $q$select (public.ingest('{"token":"zztest-wrong","sms":[],"accounts":[],"tx":[]}'::jsonb)->>'tx_added')::int$q$, 'error');
  perform pg_temp.chk('anon merchant_categories with bad token raises', 'anon', null,
    $q$select count(*) from public.merchant_categories('zztest-wrong')$q$, 'error');
  perform pg_temp.chk('anon merchant_categories with token', 'anon', null,
    $q$select count(*) from public.merchant_categories('zztest-token-not-real') where merchant_id like 'ZZTEST SHOP %'$q$, 'positive');
  perform pg_temp.chk('anon ingest chunk (sms+accounts+tx+seed) adds 1 tx', 'anon', null,
    $q$select (public.ingest('{"token":"zztest-token-not-real",
       "sms":[{"sms_id":"zztest-sms-3","datetime":"2000-01-17T12:00:00+02:00","sender":"ZZTEST","text":"Fake SMS: charged 25.00 EGP at ZZTEST SHOP 3","parsed":true}],
       "accounts":[{"account_id":"ZZTEST:0001","bank":"CIB","type":"credit card"}],
       "tx":[{"tx_id":"zztest-sms-3","datetime":"2000-01-17T12:00:00+02:00","bank":"CIB","account_id":"ZZTEST:0001","kind":"charge","currency":"EGP","amount":25.0,"merchant_id":"ZZTEST SHOP 3"}],
       "seed":{"categories":[],"rules":[]}}'::jsonb)->>'tx_added')::int$q$, 'positive');
  perform pg_temp.chk('ingest wrote merchant ZZTEST SHOP 3', null, null,
    $q$select count(*) from merchants where id = 'ZZTEST SHOP 3'$q$, 'positive');
  -- last: this call replaces all subscriptions (inside this transaction only)
  perform pg_temp.chk('anon ingest subscriptions call', 'anon', null,
    $q$select (jsonb_typeof(public.ingest('{"token":"zztest-token-not-real","subscriptions":[{"id":"zztest-sub-2","merchant_id":"ZZTEST SHOP 3",
       "cycle":"month","per_cycle":1,"currency":"EGP","amount":25.0,"monthly_cost":25.0,"account_id":"ZZTEST:0001",
       "first_charge":"2000-01-17","last_charge":"2000-01-17","next_renewal":"","status":"active","charges":1,"previous_price":""}]}'::jsonb)) = 'object')::int$q$, 'positive');
  perform pg_temp.chk('ingest wrote subscription zztest-sub-2', null, null,
    $q$select count(*) from subscriptions where id = 'zztest-sub-2'$q$, 'positive');
end $$;

-- ---------- 5. report ----------
select n, result, check_name, detail from rls_results order by n;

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
  if v_fail > 0 or current_setting('rls_check.always_report', true) = 'on' then
    raise exception E'RLS_CHECK REPORT: % of % PASS, % FAIL (transaction aborted, nothing saved)\n%',
      v_total - v_fail, v_total, v_fail, v_report;
  end if;
  raise notice 'RLS_CHECK: all % checks PASS', v_total;
end $$;

rollback;
