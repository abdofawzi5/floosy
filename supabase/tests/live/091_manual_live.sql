-- Live check for hand-added transactions on live migration 011 (task 091). One transaction, never commits:
-- the last DO block always RAISES the report, so everything is rolled back. Send as ONE execute_sql query.
-- Real owner uid and ingest token are read from private.config into settings and are never printed.
-- Existing account / merchant / category / tags are picked by query. Rate days are picked on days with no rows at all.
begin;
select set_config('live_check.uid', (select value from private.config where key = 'owner_uid'), true);
select set_config('live_check.tok', (select value from private.config where key = 'ingest_token'), true);

create temp table rls_results (n serial, check_name text, result text, detail text);
create temp table pick (k text primary key, v text);
-- p_role null = session role (postgres, what the sync RPCs see); 'authenticated' = the owner
create function pg_temp.chk(p_name text, p_role text, p_sql text, p_expect text) returns void language plpgsql as $f$
declare v_n numeric; v_state text; v_msg text; v_pass boolean;
begin
  if p_role is not null then
    perform set_config('request.jwt.claims', json_build_object('sub', current_setting('live_check.uid'), 'role', p_role)::text, true);
    perform set_config('request.jwt.claim.sub', current_setting('live_check.uid'), true);
    perform set_config('role', p_role, true);
  end if;
  begin execute p_sql into v_n; exception when others then v_state := sqlstate; v_msg := sqlerrm; end;
  perform set_config('role', 'none', true);
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  v_pass := case p_expect when 'positive' then v_state is null and v_n > 0 when 'zero' then v_state is null and v_n = 0 end;
  insert into rls_results (check_name, result, detail) values (p_name, case when v_pass then 'PASS' else 'FAIL' end,
    'expect ' || p_expect || case when v_pass then '' when v_state is not null then format('; got error %s', v_state) else format('; got %s', v_n) end);
end $f$;
create function pg_temp.o(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, 'authenticated', q, e) $f$;
create function pg_temp.s(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, null, q, e) $f$;
-- one manual-row insert, returns the inserted count
create function pg_temp.ins(p_kind text, p_cur text, p_cat text, p_acct text, p_merch text, p_day date) returns text language sql as $f$
  select format('with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override, account_id, merchant_id)
    values (''manual'', %L, %L, %L, %L::timestamptz, 12.5, %L, %L, %L, %L) returning 1) select count(*) from i',
    case when p_acct is null then 'cash' else 'CIB' end, p_kind, p_cur, p_day || ' 12:00+00', 'ZZ091 ' || p_kind || ' ' || p_cur, p_cat, p_acct, p_merch) $f$;

do $$
declare
  acct text; merch text; cat text; t1 text; t2 text; d1 date; d2 date; k text; spend constant text[] := array['charge','refund','cash_expense'];
begin
  select id into acct from accounts where bank <> 'cash' order by id limit 1;
  select id into merch from merchants order by id limit 1;
  select id into cat from categories where type in ('expense','installment') order by id limit 1;
  -- two throwaway tags (rolled back): real tags may be disabled or fewer than 2
  insert into tags (id, name, name_ar, color, disabled) values ('zz091-tag-1', 'ZZ091 Tag 1', 'ZZ091 وسم 1', 1, false), ('zz091-tag-2', 'ZZ091 Tag 2', 'ZZ091 وسم 2', 1, false);
  t1 := 'zz091-tag-1'; t2 := 'zz091-tag-2';
  select min(d), max(d) into d1, d2 from (select d::date d from generate_series('2024-06-03'::date, '2025-06-25', '1 day') d
    where extract(day from d) between 3 and 25 and not exists (select 1 from transactions t where (t.occurred_at at time zone 'Africa/Cairo')::date = d::date) order by d limit 2) x;
  insert into pick values ('acct', acct), ('merch', merch), ('cat', cat), ('t1', t1), ('t2', t2), ('d1', d1::text), ('d2', d2::text);
  perform pg_temp.s('fixtures found (account, merchant, category, 2 tags, 2 free days)', format('select (%L is not null and %L is not null and %L is not null and %L is not null and %L <> %L and %L is not null and %L <> %L)::int', acct, merch, cat, t1, t1, t2, d1, d1, d2), 'positive');

  -- 1. owner inserts one row of each kind (charge carries a merchant)
  foreach k in array spend || array['atm','xfer_out','xfer_in','salary','card_payment'] loop
    perform pg_temp.o('owner insert ' || k, pg_temp.ins(k, 'EGP', case when k = any(spend) then cat end,
      case when k <> 'cash_expense' then acct end, case when k = 'charge' then merch end, d2), 'positive');
  end loop;
  perform pg_temp.o('owner insert foreign cash_expense (GBP)', pg_temp.ins('cash_expense', 'GBP', cat, null, null, d1), 'positive');
  perform pg_temp.o('owner insert pending USD charge', pg_temp.ins('charge', 'USD', cat, acct, null, d1), 'positive');
  perform pg_temp.o('owner insert pending EUR charge', pg_temp.ins('charge', 'EUR', cat, acct, null, d2), 'positive');
  perform pg_temp.o('owner adds two tags to the merchant charge', format($q$with t as (insert into transaction_tags (transaction_id, tag_id)
    select x.id, y from transactions x, unnest(array[%L, %L]) y where x.description = 'ZZ091 charge EGP' returning 1) select count(*) from t$q$, t1, t2), 'positive');
  perform pg_temp.s('merchant charge has its merchant and 2 tags', $q$select (count(*) = 1)::int from transactions x where description = 'ZZ091 charge EGP'
    and merchant_id is not null and (select count(*) from transaction_tags g where g.transaction_id = x.id) = 2$q$, 'positive');
  perform pg_temp.s('11 fixture rows exist', $q$select (count(*) = 11)::int from transactions where description like 'ZZ091 %'$q$, 'positive');

  -- 2. edits, then one delete
  perform pg_temp.o('owner edits charge amount, note, description', $q$with u as (update transactions set amount = 99, note = 'ZZ091 note', description = 'ZZ091 charge EGP edited'
    where description = 'ZZ091 charge EGP' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.o('owner edits refund amount', $q$with u as (update transactions set amount = 7 where description = 'ZZ091 refund EGP' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.o('owner edits salary kind to xfer_in', $q$with u as (update transactions set kind = 'xfer_in' where description = 'ZZ091 salary EGP' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.s('edits are stored', $q$select (count(*) = 3)::int from transactions where (description = 'ZZ091 charge EGP edited' and amount = 99 and note = 'ZZ091 note')
    or (description = 'ZZ091 refund EGP' and amount = 7) or (description = 'ZZ091 salary EGP' and kind = 'xfer_in')$q$, 'positive');
  perform pg_temp.o('owner deletes the atm row', $q$with d as (delete from transactions where description = 'ZZ091 atm EGP' returning 1) select count(*) from d$q$, 'positive');
  perform pg_temp.s('atm row is gone, 10 left', $q$select (count(*) = 10)::int from transactions where description like 'ZZ091 %'$q$, 'positive');

  -- 3. pending_fx_dates as the server side (token only read inside SQL)
  perform pg_temp.s('pending_fx_dates lists the pending USD row day', format($q$select count(*) from public.pending_fx_dates(current_setting('live_check.tok')) where currency = 'USD' and day = %L$q$, d1), 'positive');
  perform pg_temp.s('pending_fx_dates does NOT list the manual EUR row day', format($q$select count(*) from public.pending_fx_dates(current_setting('live_check.tok')) where currency = 'EUR' and day = %L$q$, d2), 'zero');
  perform pg_temp.s('pending_fx_dates does NOT list the foreign GBP cash row', format($q$select count(*) from public.pending_fx_dates(current_setting('live_check.tok')) where currency = 'GBP' and day = %L$q$, d1), 'zero');

  -- 4. set_fx_rates as the server side
  perform pg_temp.s('set_fx_rates fills exactly 1 row (the USD one)', format($q$select ((public.set_fx_rates(jsonb_build_object('token', current_setting('live_check.tok'), 'rates',
    jsonb_build_array(jsonb_build_object('currency','USD','day',%L,'egp_per_unit',47.5), jsonb_build_object('currency','EUR','day',%L,'egp_per_unit',52)))))->>'rows_filled' = '1')::int$q$, d1, d2), 'positive');
  perform pg_temp.s('USD row got rate 47.5 with fx_source api', $q$select count(*) from transactions where description = 'ZZ091 charge USD' and fx_rate = 47.5 and fx_source = 'api'$q$, 'positive');
  perform pg_temp.s('EUR manual row stayed null', $q$select count(*) from transactions where description = 'ZZ091 charge EUR' and fx_rate is null and fx_source is null$q$, 'positive');
  perform pg_temp.s('GBP manual row stayed null', $q$select count(*) from transactions where description = 'ZZ091 cash_expense GBP' and fx_rate is null and fx_source is null$q$, 'positive');

  -- 5. owner sets the EUR rate by hand
  perform pg_temp.o('owner sets EUR rate with fx_source manual', $q$with u as (update transactions set fx_rate = 55, fx_source = 'manual' where description = 'ZZ091 charge EUR' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.s('EUR row now has the hand rate', $q$select count(*) from transactions where description = 'ZZ091 charge EUR' and fx_rate = 55 and fx_source = 'manual'$q$, 'positive');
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
