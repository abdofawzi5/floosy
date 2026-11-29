-- Live check for 019 (owner can edit rules), task 099 follow-up. Needs 001..015 live; 016/017 not needed.
-- One transaction, never commits: the last DO block RAISES the report. Send as ONE execute_sql query.
-- 019 is embedded verbatim between the sql19 dollar-quote markers (check_embed.py verifies that), skipped when already live.
-- The real owner uid is read from private.config into a setting and never printed. Fixtures are made up (ZZ019).
begin;
select set_config('live_check.uid', (select value from private.config where key = 'owner_uid'), true);
select set_config('live_check.other', '00000000-0000-4000-8000-000000000019', true);
do $mig$ begin
  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'rules' and policyname = 'owner_update') then return; end if;
  execute $sql19$
-- 019: let the owner edit rules (needed by the MCP edit_rule tool).
-- NOT APPLIED by the task that wrote it (099 follow-up, review 102). Applying it is an owner step.
--
-- What changes and why:
--   * 003 granted only INSERT on rules, so an UPDATE is refused. This grants UPDATE on the four
--     editable columns (priority, pattern, category_id, note), like the other owner-edited tables.
--   * New owner_update policy on rules: only is_owner() may update, using and with check.
--   * The rules_changed trigger (001) is "after insert or update or delete ... for each statement",
--     and 003 made it security definer. So an update already re-runs reapply_rules(); no trigger change.
--   * Nothing granted to anon. No new table. ingest() is not changed.
-- Manual steps: none.

grant update (priority, pattern, category_id, note) on public.rules to authenticated;

create policy owner_update on public.rules for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- Self-check after applying (expect 1 row each, and no anon row):
--   select 1 from information_schema.column_privileges where table_name='rules' and privilege_type='UPDATE' and grantee='authenticated' and column_name='pattern';
--   select 1 from pg_policies where tablename='rules' and policyname='owner_update';
--   select 1 from information_schema.role_table_grants where table_name='rules' and grantee='anon';  -- expect 0 rows
$sql19$;
end $mig$;

create temp table rls_results (n serial, check_name text, result text, detail text);
-- p_role null = session role; p_uid: setting name holding the jwt sub. p_expect: positive | zero | an sqlstate (e.g. 42501)
create function pg_temp.chk(p_name text, p_role text, p_uid text, p_sql text, p_expect text) returns void language plpgsql as $f$
declare v_n numeric; v_state text; v_pass boolean;
begin
  if p_role is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', current_setting(p_uid), 'role', p_role)::text, true);
    perform set_config('request.jwt.claim.sub', current_setting(p_uid), true);
    perform set_config('role', p_role, true);
  end if;
  begin execute p_sql into v_n; exception when others then v_state := sqlstate; end;
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  v_pass := case p_expect when 'positive' then v_state is null and v_n > 0 when 'zero' then v_state is null and v_n = 0 else v_state = p_expect end;
  insert into rls_results (check_name, result, detail) values (p_name, case when v_pass then 'PASS' else 'FAIL' end,
    'expect ' || p_expect || case when v_pass then '' when v_state is not null then format('; got error %s', v_state) else format('; got %s', v_n) end);
end $f$;
create function pg_temp.o(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, 'authenticated', 'live_check.uid', q, e) $f$;
create function pg_temp.s(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, null, null, q, e) $f$;
-- one update of the fixture rule as the owner, returns the updated row count
create function pg_temp.upd(p_set text) returns text language sql as $f$
  select format('with u as (update rules set %s where id = current_setting(''live_check.rid'')::bigint returning 1) select count(*) from u', p_set) $f$;

do $$
declare cat text; cat2 text; rid bigint;
begin
  select id into cat from categories where id <> 'uncategorised' order by id limit 1;
  select id into cat2 from categories where id <> 'uncategorised' and id <> cat order by id limit 1;
  -- throwaway rule + merchant (rolled back); pattern matches nothing real
  insert into rules (priority, pattern, category_id, note) values (999999, 'ZZ019NOMATCH', cat, 'ZZ019 note') returning id into rid;
  perform set_config('live_check.rid', rid::text, true);
  insert into merchants (id) values ('ZZ019 TESTMERCH');
  create temp table base as select
    (select md5(coalesce(string_agg(r::text, '|' order by id), '')) from rules r where id <> rid) rules_md5,
    (select md5(coalesce(string_agg(m::text, '|' order by id), '')) from merchants m where id <> 'ZZ019 TESTMERCH') merch_md5;
  perform pg_temp.s('fixtures found (2 categories, rule, merchant)', format('select (%L is not null and %L is not null and %s > 0)::int', cat, cat2, rid), 'positive');
  perform pg_temp.s('fixture merchant starts uncategorised', $q$select count(*) from merchants where id = 'ZZ019 TESTMERCH' and category_id = 'uncategorised' and category_source = 'none'$q$, 'positive');

  -- owner updates each granted column
  perform pg_temp.o('owner updates priority', pg_temp.upd('priority = 5'), 'positive');
  perform pg_temp.o('owner updates note', pg_temp.upd($p$note = 'ZZ019 note 2'$p$), 'positive');
  perform pg_temp.o('owner updates category_id', format(pg_temp.upd('category_id = %L'), cat2), 'positive');
  perform pg_temp.o('owner updates pattern', pg_temp.upd($p$pattern = 'ZZ019 TESTMERCH'$p$), 'positive');
  perform pg_temp.s('all four edits are stored', format($q$select count(*) from rules where id = %s and priority = 5 and note = 'ZZ019 note 2' and category_id = %L and pattern = 'ZZ019 TESTMERCH'$q$, rid, cat2), 'positive');
  -- 001 trigger rules_changed (statement-level) runs reapply_rules(): the pattern edit now categorises the merchant
  perform pg_temp.s('rules_changed trigger re-categorised the merchant (source rule)', format($q$select count(*) from merchants where id = 'ZZ019 TESTMERCH' and category_id = %L and category_source = 'rule'$q$, cat2), 'positive');
  perform pg_temp.o('owner changes pattern away again', pg_temp.upd($p$pattern = 'ZZ019NOMATCH'$p$), 'positive');
  perform pg_temp.s('trigger put the merchant back to uncategorised', $q$select count(*) from merchants where id = 'ZZ019 TESTMERCH' and category_id = 'uncategorised' and category_source = 'none'$q$, 'positive');

  -- ungranted columns
  perform pg_temp.o('owner cannot update id', pg_temp.upd('id = default'), '42501');
  perform pg_temp.o('owner cannot update id and pattern together', pg_temp.upd($p$id = default, pattern = 'ZZ019 X'$p$), '42501');
  perform pg_temp.s('refused updates changed nothing', $q$select count(*) from rules where id = current_setting('live_check.rid')::bigint and pattern = 'ZZ019NOMATCH' and priority = 5$q$, 'positive');

  -- non-owner authenticated: 0 rows
  perform pg_temp.chk('non-owner updates 0 rows (priority)', 'authenticated', 'live_check.other', pg_temp.upd('priority = 1'), 'zero');
  perform pg_temp.chk('non-owner updates 0 rows (pattern)', 'authenticated', 'live_check.other', pg_temp.upd($p$pattern = 'ZZ019 HACK'$p$), 'zero');
  perform pg_temp.s('non-owner changed nothing', $q$select count(*) from rules where id = current_setting('live_check.rid')::bigint and priority = 5 and pattern = 'ZZ019NOMATCH'$q$, 'positive');

  -- anon
  perform pg_temp.chk('anon update denied', 'anon', 'live_check.other', pg_temp.upd('priority = 1'), '42501');
  perform pg_temp.s('anon has no grant on rules', $q$select count(*) from information_schema.role_table_grants where table_name = 'rules' and grantee = 'anon'$q$, 'zero');

  -- existing data unchanged (fixtures excluded; merchants compared after the fixture insert re-applied the rules)
  perform pg_temp.s('existing rules unchanged', $q$select (md5(coalesce(string_agg(r::text, '|' order by id), '')) = (select rules_md5 from base))::int
    from rules r where id <> current_setting('live_check.rid')::bigint$q$, 'positive');
  perform pg_temp.s('existing merchants unchanged', $q$select (md5(coalesce(string_agg(m::text, '|' order by id), '')) = (select merch_md5 from base))::int
    from merchants m where id <> 'ZZ019 TESTMERCH'$q$, 'positive');
end $$;

do $$
declare v_total int; v_fail int; v_report text;
begin
  select count(*), count(*) filter (where result <> 'PASS'),
         string_agg(format('%s %s %s', n, result, check_name) || case when result <> 'PASS' then ' -- ' || detail else '' end, E'\n' order by n)
    into v_total, v_fail, v_report from rls_results;
  raise exception E'RLS_CHECK REPORT: % of % PASS, % FAIL (transaction aborted, nothing saved)\n%', v_total - v_fail, v_total, v_fail, v_report;
end $$;

rollback;
