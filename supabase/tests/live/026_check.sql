-- Live check for migration 026 (Cash becomes a real account), task 258.
-- Needs 001..025 live (guard below). 026 is embedded verbatim and skipped when already live
-- (transactions_cash_manual_only exists); check_embed.py proves it is byte-identical:
--   python3 -I supabase/tests/live/check_embed.py 026_check.sql 026_cash_account.sql
-- ONE transaction, never commits: the first failed assertion raises '026 FAIL: <name> ...'; a clean run ends with
-- the deliberate error '026 PASS: N assertions, 0 FAIL' and `rollback;`. Send as ONE execute_sql query.
-- Only made-up data: ZZTEST ids and text, year 2000 (the Shortcut row is dated today, as the RPC always does).
-- Real rows are only counted, never printed. The owner_uid, sync token, Shortcut token hash and the
-- cash_shortcut flag are replaced inside this transaction only (rollback restores them).
-- owner = 00..a001.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regprocedure('public.merge_merchants(text,text[])') is null or to_regprocedure('public.add_cash_shortcut(jsonb)') is null then
    raise exception 'live guard: 001-025 are not live (merge_merchants or add_cash_shortcut missing); apply them first';
  end if;
end $g$;
select set_config('live_check.cat', (select id from public.categories where type = 'expense' order by id limit 1), true);
-- A cash row in the old shape (no account), added before 026 runs; when 026 is live the guard already fills it.
insert into public.transactions (id, source, kind, currency, occurred_at, amount, description, category_override)
  values ('zztest-ca-legacy', 'manual', 'cash_expense', 'EGP', '2000-06-01 10:00+00', 25, 'ZZTEST legacy cash', current_setting('live_check.cat'));
do $mig$ begin
  if exists (select 1 from pg_constraint where conrelid = 'public.transactions'::regclass and conname = 'transactions_cash_manual_only') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 026:live', true); return; end if;
  execute $sql026$
-- 026: Cash becomes a real account. Every hand-added cash expense moves onto it.
-- NOT APPLIED by the task that wrote it (258). Task 261 applies it, after review 260. Apply 026 before 027.
--
-- What changes and why:
--   * Until now a cash expense was "account_id null + bank 'cash'". The Accounts tab and the account filter
--     need Cash as a row like any card, so it becomes accounts row ('cash', bank 'cash', type 'cash', no label).
--   * Data: every manual cash_expense row with no account gets account_id 'cash'. bank stays 'cash' on those
--     rows (the guard derives it from accounts.bank, which is 'cash'). No other row changes.
--   * transactions_manual_shape (016): the cash branch now needs account_id = 'cash' instead of null, and
--     the other branch refuses the cash account. Every other part is 016's text unchanged.
--   * New check transactions_cash_manual_only: a non-manual row (SMS or statement) never uses the cash
--     account. It covers an SMS account edit (020) and a statement import (016).
--   * transactions_guard: 024's body. One change: a manual row with no account and kind 'cash_expense' gets
--     account_id 'cash' before bank is derived, and a manual or statement row's bank is then always
--     accounts.bank (the old "null account -> 'cash'" case is gone). So clients that still send no account
--     (the web before task 263, the MCP server, the iPhone Shortcut) keep working.
--
-- Not changed: add_cash_shortcut (017; it sends no account, the guard fills it in), ingest(), views, grants,
--   policies. No new grant to anyone. transactions_guard keeps its revoke.
-- Manual steps: none.

-- ---------- the cash account ----------
insert into public.accounts (id, bank, type, label) values ('cash', 'cash', 'cash', null) on conflict (id) do nothing;

-- ---------- guard: 024's body; a manual cash expense with no account lands on 'cash' ----------
create or replace function public.transactions_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  b jsonb;
  -- 024: set only inside merge_merchants (transaction-local); not reachable from the API.
  merging constant boolean := coalesce(current_setting('app.merging', true), '') = 'on';
begin
  -- 020: only this trigger writes bank_values; a client value is ignored.
  if tg_op = 'INSERT' then
    new.bank_values := '{}';
  else
    new.bank_values := old.bank_values;
  end if;

  if tg_op = 'UPDATE' and old.source = 'sms' then
    if (new.occurred_at, new.currency, new.amount, new.merchant_id, new.source,
        new.statement_ref, new.statement_batch)
       is distinct from
       (old.occurred_at, old.currency, old.amount,
        case when merging then new.merchant_id else old.merchant_id end, old.source,
        old.statement_ref, old.statement_batch) then
      raise exception 'SMS transactions: amount, date, currency and merchant are read-only';
    end if;
    b := old.bank_values;
    if new.kind is distinct from old.kind then
      if not b ? 'kind' then b := b || jsonb_build_object('kind', old.kind); end if;
      if new.kind = b->>'kind' then b := b - 'kind'; end if;
    end if;
    if new.description is distinct from old.description then
      if not b ? 'description' then b := b || jsonb_build_object('description', old.description); end if;
      if new.description is not distinct from b->>'description' then b := b - 'description'; end if;
    end if;
    if new.account_id is distinct from old.account_id then
      if not b ? 'account_id' then
        b := b || jsonb_build_object('account_id', old.account_id, 'bank', old.bank);
      end if;
      if new.account_id is not distinct from b->>'account_id' then
        new.bank := b->>'bank';
        b := b - 'account_id' - 'bank';
      elsif new.account_id is null then
        raise exception 'an SMS transaction can only move to another account';
      else
        -- A missing account gives null here; the FK and not-null then reject the row.
        new.bank := (select a.bank from public.accounts a where a.id = new.account_id);
      end if;
    else
      new.bank := old.bank;
    end if;
    if (new.fx_rate, new.fx_source) is distinct from (old.fx_rate, old.fx_source) then
      -- A first rate on a pending row is not an edit.
      if not b ? 'fx_rate' and old.fx_rate is not null then
        b := b || jsonb_build_object('fx_rate', old.fx_rate, 'fx_source', old.fx_source);
      end if;
      if b ? 'fx_rate' and new.fx_rate = (b->>'fx_rate')::numeric then
        new.fx_source := b->>'fx_source';
        b := b - 'fx_rate' - 'fx_source';
      end if;
    end if;
    new.bank_values := b;
    return new;
  end if;
  if tg_op = 'UPDATE' and old.source <> 'manual' then
    if (new.occurred_at, new.bank, new.account_id, new.kind, new.currency, new.amount,
        new.merchant_id, new.source, new.description, new.statement_ref, new.statement_batch)
       is distinct from
       (old.occurred_at, old.bank, old.account_id, old.kind, old.currency, old.amount,
        case when merging then new.merchant_id else old.merchant_id end,
        old.source, old.description, old.statement_ref, old.statement_batch) then
      raise exception 'bank transactions are read-only except category, note, rate and worth it';
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and new.source is distinct from old.source then
    raise exception 'source is read-only';
  end if;
  if new.source in ('manual','statement') then
    if (new.occurred_at at time zone 'Africa/Cairo')::date > (now() at time zone 'Africa/Cairo')::date then
      raise exception 'a % transaction cannot be dated in the future', new.source;
    end if;
    -- 026: old clients send a cash expense with no account; it belongs to the cash account.
    if new.source = 'manual' and new.account_id is null and new.kind = 'cash_expense' then
      new.account_id := 'cash';
    end if;
    -- A missing account gives null here; the FK and not-null then reject the row.
    new.bank := (select a.bank from public.accounts a where a.id = new.account_id);
  end if;
  if tg_op = 'INSERT' and new.source = 'statement' then
    new.id := 'stmt:' || gen_random_uuid()::text;  -- 016: a column default cannot depend on source
  end if;
  return new;
end $$;
revoke all on function public.transactions_guard() from public, anon, authenticated;

-- ---------- move the cash rows, then the shapes ----------
alter table public.transactions drop constraint transactions_manual_shape;
update public.transactions set account_id = 'cash'
  where source = 'manual' and account_id is null and kind = 'cash_expense';
alter table public.transactions add constraint transactions_manual_shape check (
  source <> 'manual' or (
    amount > 0
    and btrim(coalesce(description, '')) <> ''
    and kind in ('charge','refund','cash_expense','atm','xfer_out','xfer_in','salary','card_payment')
    and currency ~ '^[A-Z]{3}$'
    and ((account_id is not distinct from 'cash' and bank = 'cash' and kind = 'cash_expense')
         or (account_id is not null and account_id <> 'cash' and kind <> 'cash_expense'))
    and (kind not in ('charge','refund','cash_expense') or category_override is not null)));

alter table public.transactions add constraint transactions_cash_manual_only
  check (source = 'manual' or account_id is distinct from 'cash');
$sql026$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 026:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
insert into private.config (key, value) values ('ingest_token', 'zztest-sync-token') on conflict (key) do update set value = excluded.value;
insert into private.config (key, value) values ('shortcut_token_sha256', encode(sha256(convert_to('zztest-shortcut-token', 'UTF8')), 'hex'))
  on conflict (key) do update set value = excluded.value;
update public.settings set features = features || '{"cash_shortcut": true}'::jsonb;
-- ===== fixtures =====
insert into public.accounts (id, bank, type) values ('ZZTEST:0258', 'ZZTEST', 'credit card'), ('ZZTEST:0259', 'ZZTEST2', 'credit card');
insert into public.merchants (id) values ('ZZTEST CA M'), ('ZZTEST CA N');
insert into public.raw_sms (id, received_at, sender, body, parsed) values ('zztest-ca-s1', '2000-06-02 10:00+00', 'ZZTEST', 'Made-up SMS zztest-ca-s1', true);
insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id) values
  ('zztest-ca-s1', '2000-06-02 10:00+00', 'ZZTEST', 'ZZTEST:0258', 'charge', 'EGP', 100, 'ZZTEST CA M');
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
-- o / a: run as owner / anon; s: session role (no RLS, no column grants: tests the trigger and checks alone)
create function pg_temp.o(p_sql text) returns text language sql as $f$ select pg_temp.run('authenticated', '00000000-0000-4000-8000-00000000a001', p_sql) $f$;
create function pg_temp.a(p_sql text) returns text language sql as $f$ select pg_temp.run('anon', null, p_sql) $f$;
create function pg_temp.s(p_sql text) returns text language sql as $f$ select pg_temp.run(null, null, p_sql) $f$;
-- ins: a manual insert as the owner, with the given kind and account (null = column left out), returning account_id/bank
create function pg_temp.ins(p_kind text, p_account text) returns text language sql as $f$
  select pg_temp.o(format($q$with r as (insert into public.transactions (source, kind, currency, occurred_at, amount, description, category_override%s)
    values ('manual', %L, 'EGP', '2000-06-03 10:00+00', 30, 'ZZTEST ca insert', %L%s) returning account_id || '/' || bank) select * from r$q$,
    case when p_account is null then '' else ', account_id' end, p_kind, current_setting('live_check.cat'),
    case when p_account is null then '' else ', ' || quote_literal(p_account) end)) $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '026 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- starts: the result starts with the prefix (e.g. 'ERR:23514' for a check violation)
create function pg_temp.starts(p_name text, p_got text, p_prefix text) returns void language plpgsql as $f$
begin
  if p_got is null or left(p_got, length(p_prefix)) <> p_prefix then raise exception '026 FAIL: % (got %, want %...)', p_name, p_got, p_prefix; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;

do $$
declare
  shape constant text := 'ERR:23514:new row for relation "transactions" violates check constraint "transactions_manual_shape"';
  only_manual constant text := 'ERR:23514:new row for relation "transactions" violates check constraint "transactions_cash_manual_only"';
  frozen constant text := 'ERR:P0001:SMS transactions: amount, date, currency and merchant are read-only';
  sc_id text;
begin
  -- ===== the account and the moved rows =====
  perform pg_temp.eq('cash account row', pg_temp.s(
    $q$select concat_ws('/', bank, type, coalesce(label, '-')) from public.accounts where id = 'cash'$q$), 'cash/cash/-');
  perform pg_temp.eq('owner sees the cash account', pg_temp.o($q$select count(*) from public.accounts where id = 'cash'$q$), '1');
  perform pg_temp.eq('old-shape cash row is on the cash account', pg_temp.s(
    $q$select account_id || '/' || bank from public.transactions where id = 'zztest-ca-legacy'$q$), 'cash/cash');
  perform pg_temp.eq('no manual cash row is left without an account', pg_temp.s(
    $q$select count(*) from public.transactions where source = 'manual' and kind = 'cash_expense' and account_id is null$q$), '0');
  perform pg_temp.eq('every manual cash row: account cash, bank cash', pg_temp.s(
    $q$select count(*) from public.transactions where source = 'manual' and kind = 'cash_expense'
       and (account_id is distinct from 'cash' or bank is distinct from 'cash')$q$), '0');
  perform pg_temp.eq('only manual cash rows use the cash account', pg_temp.s(
    $q$select count(*) from public.transactions where account_id = 'cash' and (source <> 'manual' or kind <> 'cash_expense')$q$), '0');

  -- ===== manual inserts (owner) =====
  perform pg_temp.eq('cash expense with no account lands on cash', pg_temp.ins('cash_expense', null), 'cash/cash');
  perform pg_temp.eq('cash expense on the cash account works', pg_temp.ins('cash_expense', 'cash'), 'cash/cash');
  perform pg_temp.eq('cash expense on a bank account fails', pg_temp.ins('cash_expense', 'ZZTEST:0258'), shape);
  perform pg_temp.eq('charge on the cash account fails', pg_temp.ins('charge', 'cash'), shape);
  perform pg_temp.starts('charge with no account fails (no bank)', pg_temp.ins('charge', null), 'ERR:23502:');
  perform pg_temp.eq('charge on a bank account still works', pg_temp.ins('charge', 'ZZTEST:0258'), 'ZZTEST:0258/ZZTEST');
  perform pg_temp.eq('client bank value is ignored', pg_temp.o(
    $q$with r as (insert into public.transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'CIB', 'cash_expense', 'EGP', '2000-06-03 10:00+00', 30, 'ZZTEST ca bank', current_setting('live_check.cat')) returning account_id || '/' || bank)
       select * from r$q$), 'cash/cash');

  -- ===== manual edits (owner) =====
  perform pg_temp.eq('cash row to a bank charge: bank follows the account', pg_temp.o(
    $q$with r as (update public.transactions set kind = 'charge', account_id = 'ZZTEST:0258' where id = 'zztest-ca-legacy' returning account_id || '/' || bank) select * from r$q$),
    'ZZTEST:0258/ZZTEST');
  perform pg_temp.eq('back to cash with no account: lands on cash', pg_temp.o(
    $q$with r as (update public.transactions set kind = 'cash_expense', account_id = null where id = 'zztest-ca-legacy' returning account_id || '/' || bank) select * from r$q$),
    'cash/cash');

  -- ===== iPhone Shortcut (anon, its own token) =====
  sc_id := pg_temp.a($q$select public.add_cash_shortcut('{"token":"zztest-shortcut-token","amount":"12.50","description":"ZZTEST taxi"}'::jsonb)->>'id'$q$);
  perform pg_temp.starts('add_cash_shortcut works', sc_id, 'manual:');
  perform pg_temp.eq('add_cash_shortcut row lands on cash', pg_temp.s(
    format($q$select account_id || '/' || bank || '/' || kind from public.transactions where id = %L$q$, sc_id)), 'cash/cash/cash_expense');

  -- ===== SMS and statement rows never use the cash account =====
  perform pg_temp.eq('SMS row cannot move to the cash account (owner)', pg_temp.o(
    $q$update public.transactions set account_id = 'cash' where id = 'zztest-ca-s1'$q$), only_manual);
  perform pg_temp.eq('SMS row can still move to another bank account', pg_temp.o(
    $q$with r as (update public.transactions set account_id = 'ZZTEST:0259' where id = 'zztest-ca-s1' returning account_id || '/' || bank || '/' || (bank_values->>'account_id')) select * from r$q$),
    'ZZTEST:0259/ZZTEST2/ZZTEST:0258');
  perform pg_temp.eq('SMS row moves back: trail cleared', pg_temp.o(
    $q$with r as (update public.transactions set account_id = 'ZZTEST:0258' where id = 'zztest-ca-s1' returning account_id || '/' || bank || '/' || bank_values::text) select * from r$q$),
    'ZZTEST:0258/ZZTEST/{}');
  perform pg_temp.eq('statement row on the cash account fails', pg_temp.s(
    $q$insert into public.transactions (source, kind, currency, occurred_at, amount, account_id, statement_ref, statement_batch)
       values ('statement', 'charge', 'EGP', '2000-06-04 10:00+00', 20, 'cash', 'cash:zztest-ca-1', gen_random_uuid())$q$), only_manual);
  perform pg_temp.eq('statement row on a bank account still works', pg_temp.s(
    $q$with r as (insert into public.transactions (source, kind, currency, occurred_at, amount, account_id, statement_ref, statement_batch)
       values ('statement', 'charge', 'EGP', '2000-06-04 10:00+00', 20, 'ZZTEST:0258', 'ZZTEST:zztest-ca-2', gen_random_uuid()) returning bank) select * from r$q$), 'ZZTEST');

  -- ===== SMS frozen columns still frozen (session role: the trigger alone) =====
  perform pg_temp.eq('SMS amount frozen', pg_temp.s($q$update public.transactions set amount = 1 where id = 'zztest-ca-s1'$q$), frozen);
  perform pg_temp.eq('SMS date frozen', pg_temp.s($q$update public.transactions set occurred_at = '2000-06-05 10:00+00' where id = 'zztest-ca-s1'$q$), frozen);
  perform pg_temp.eq('SMS currency frozen', pg_temp.s($q$update public.transactions set currency = 'USD' where id = 'zztest-ca-s1'$q$), frozen);
  perform pg_temp.eq('SMS merchant frozen', pg_temp.s($q$update public.transactions set merchant_id = 'ZZTEST CA N' where id = 'zztest-ca-s1'$q$), frozen);

  -- ===== guard shape =====
  perform pg_temp.eq('transactions_guard: search_path empty, not definer, no execute for API roles', pg_temp.s(
    $q$select (not prosecdef and proconfig = array['search_path=""']
       and not has_function_privilege('anon', 'public.transactions_guard()', 'execute')
       and not has_function_privilege('authenticated', 'public.transactions_guard()', 'execute'))::text
       from pg_proc where oid = 'public.transactions_guard()'::regprocedure$q$), 'true');

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '026 PASS: % assertions, 0 FAIL (%)', current_setting('live_check.n', true), current_setting('live_check.applied', true);
end $$;
rollback;
