-- Compact live check for migration 011 only (task 084). Needs 003..010 already live.
-- Same pattern as 009_010_check.sql: one transaction, never commits; the last DO block RAISES the full
-- report (always, while live_check.always_report = 'on'), so nothing is saved. Send as ONE execute_sql query.
-- 011 is embedded verbatim from supabase/migrations and skipped when already live.
-- Only made-up data: ZZTEST ids, fake uuids, fake token. Fixture dates: 2000-03 (views), 2000-08 (v_review),
-- 2000-09 (row edits), 2000-10 (ingest). 2025-02-09..13 is used for the FX RPCs: real rows in that window are
-- deleted inside the transaction only (rolled back). Real private.config rows are overwritten in the transaction only.
begin;
select set_config('live_check.always_report', 'on', true);
select set_config('live_check.applied', 'migrations:', true);

do $mig$
begin
  if has_column_privilege('authenticated', 'public.transactions', 'account_id', 'INSERT') then
    raise notice 'migration 011: already applied, testing live state';
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 011:live', true);
    return;
  end if;
  raise notice 'migration 011: not live, applying inside this transaction';
  execute $sql11$
-- 011: hand-added transactions of any kind (except declined), with an optional merchant.
-- NOT APPLIED by the task that wrote it (083). Task 086 applies it, after 009 and 010.
--
-- What changes and why:
--   * The owner can add, edit and delete hand-added rows (source 'manual') of these kinds:
--     charge, refund, cash_expense, atm, xfer_out, xfer_in, salary, card_payment. Never declined.
--     004 only allowed EGP cash expenses.
--   * Shape: amount > 0, a non-blank description, currency any 3-letter code (cash expense too).
--     Cash rows are exactly bank 'cash' + no account + cash_expense; every other manual row has an
--     account and is not cash_expense. merchant_id may be set, but only to an existing merchant (FK).
--   * Bank: for a manual row the trigger sets bank from accounts.bank (or 'cash' with no account) on
--     insert and update, so a client cannot pick a bank that does not match the account.
--   * Category: spending kinds (charge, refund, cash_expense) need an expense/installment category;
--     flow kinds may leave category_override null (the view then uses the kind's default) or pick any.
--   * Rates: a manual insert may carry fx_rate with fx_source 'manual', or neither (rate pending).
--     fx_source 'api' on insert is refused. Hand-added non-USD foreign rows are never auto-rated:
--       - pending_fx_dates: diff vs 007 = skips rows where source = 'manual' and currency <> 'USD'.
--       - set_fx_rates:     diff vs 007 = never updates rows where source = 'manual' and currency <> 'USD'.
--   * Dates: a manual row cannot be dated in the future (Cairo), on insert (policy and trigger) and update.
--   * SMS rows stay read-only except category, note and rate (merchant_id stays frozen); the trigger
--     enforces it, because column grants are table-wide.
--   * ingest() is changed in one place only (review 074 finding): it stored display_name = merchant id,
--     which breaks 010's merchants_display_name_check (trimmed, 1..80 chars, no control characters)
--     for a long or odd id and failed the whole sync. It now stores the id as display_name only when
--     it passes that check, else null (never truncated). Body is otherwise 008's (the latest
--     definition; 009 and 010 do not redefine it); signature, security definer, search_path,
--     revoke and grant are unchanged. merchant_categories() is not changed.
--
-- Ids: manual rows keep 004's default 'manual:' || gen_random_uuid(). SMS ids are message GUIDs
-- sent by the sync, so the two cannot collide. There is no grant on id, so the owner cannot send one.
--
-- Merchant effects (checked):
--   * v_transactions uses m.category_id only when category_override is null. Spending manual rows
--     always have an override, so a merchant never changes their category. A flow row with no
--     override uses its kind's category first (atm -> cash, etc.), before the merchant's.
--   * v_review is redefined (same columns, grant kept) to count source = 'sms' rows only, so a manual
--     row with an uncategorised merchant does not change tx_count, total_egp, last_seen or
--     example_sms (max(t.id) would otherwise pick the 'manual:...' id, which has no raw_sms row).
--   * Subscriptions: mac-sync/sync.py subscriptions() reads only local SMS, so manual rows never
--     create or change a subscription. No change needed.
-- Views (checked, not changed): v_transactions, v_spending, v_monthly_summary, v_monthly_totals and
--   v_month_rates count manual rows by kind exactly as SMS rows (e.g. a manual charge in card_egp,
--   a manual atm in cash_withdrawn_egp, a pending foreign row in foreign_pending). transactions gets no
--   new column, so t.* in v_transactions is unchanged.
--
-- Manual steps: none.

-- ---------- manual-row shape ----------
alter table public.transactions drop constraint transactions_manual_shape;
alter table public.transactions add constraint transactions_manual_shape check (
  source = 'sms' or (
    amount > 0
    and btrim(coalesce(description, '')) <> ''
    and kind in ('charge','refund','cash_expense','atm','xfer_out','xfer_in','salary','card_payment')
    and currency ~ '^[A-Z]{3}$'
    and ((bank = 'cash' and account_id is null and kind = 'cash_expense')
         or (account_id is not null and kind <> 'cash_expense'))
    and (kind not in ('charge','refund','cash_expense') or category_override is not null)));
-- transactions_cash_expense_manual, transactions_fx_pair and transactions_fx_foreign_only (004) are kept.

-- ---------- guard: SMS rows read-only, manual bank from account, no future dates ----------
create or replace function public.transactions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.source = 'sms' then
    if (new.occurred_at, new.bank, new.account_id, new.kind, new.currency, new.amount,
        new.merchant_id, new.source, new.description)
       is distinct from
       (old.occurred_at, old.bank, old.account_id, old.kind, old.currency, old.amount,
        old.merchant_id, old.source, old.description) then
      raise exception 'bank transactions are read-only except category, note and rate';
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and new.source is distinct from old.source then
    raise exception 'source is read-only';
  end if;
  if new.source = 'manual' then
    if (new.occurred_at at time zone 'Africa/Cairo')::date > (now() at time zone 'Africa/Cairo')::date then
      raise exception 'a manual transaction cannot be dated in the future';
    end if;
    -- A missing account gives null here; the FK and not-null then reject the row.
    new.bank := case when new.account_id is null then 'cash'
                     else (select a.bank from public.accounts a where a.id = new.account_id) end;
  end if;
  return new;
end $$;
revoke all on function public.transactions_guard() from public, anon, authenticated;
drop trigger transactions_guard on public.transactions;
create trigger transactions_guard before insert or update on public.transactions
  for each row execute function public.transactions_guard();

-- ---------- grants (on top of 003's and 004's; still none on id, no update on source) ----------
grant insert (account_id, merchant_id, fx_rate, fx_source) on public.transactions to authenticated;
grant update (kind, account_id, currency, merchant_id) on public.transactions to authenticated;

-- ---------- policies (owner_update 003 and owner_delete_manual 004 are kept) ----------
drop policy owner_insert_manual on public.transactions;
create policy owner_insert_manual on public.transactions for insert to authenticated
  with check ((select public.is_owner())
              and source = 'manual'
              and (occurred_at at time zone 'Africa/Cairo')::date <= (now() at time zone 'Africa/Cairo')::date
              and (fx_source is null or fx_source = 'manual')
              and (kind not in ('charge','refund','cash_expense')
                   or exists (select 1 from public.categories c
                              where c.id = category_override and c.type in ('expense','installment'))));
-- Restrictive, so it is ANDed with 003's owner_update: a manual spending row must keep a spending
-- category, or it would silently drop out of v_spending.
drop policy manual_spending_category on public.transactions;
create policy manual_spending_category on public.transactions as restrictive for update to authenticated
  using (true)
  with check (source <> 'manual'
              or kind not in ('charge','refund','cash_expense')
              or exists (select 1 from public.categories c
                         where c.id = category_override and c.type in ('expense','installment')));

-- ---------- v_review: SMS rows only (same columns as 001) ----------
create or replace view public.v_review with (security_invoker = true) as
select m.id as merchant_id, count(t.id) filter (where t.kind = 'charge') tx_count,
       coalesce(sum(case when t.kind='charge' then t.amount when t.kind='refund' then -t.amount end)
                filter (where t.currency='EGP'), 0) total_egp,
       max(t.occurred_at)::date last_seen,
       (select body from public.raw_sms r where r.id = max(t.id)) example_sms
from public.merchants m join public.transactions t on t.merchant_id = m.id and t.source = 'sms'
where m.category_id = 'uncategorised' and m.category_source <> 'manual'
group by m.id order by total_egp desc;
grant select on public.v_review to authenticated;

-- ---------- pending_fx_dates: 007 plus "skip manual non-USD rows" ----------
create or replace function public.pending_fx_dates(token text) returns table (currency text, day date)
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Africa/Cairo')::date;
  api_first_day constant date := '2024-03-02';  -- first day the rate API has data (earlier days 404)
begin
  if coalesce(token, '') = ''
     or token is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  return query
  select q.currency, q.day from (
  select t.currency::text as currency, (t.occurred_at at time zone 'Africa/Cairo')::date as day
  from public.transactions t
  where t.currency <> 'EGP' and t.fx_rate is null and t.kind <> 'declined'
    and not (t.source = 'manual' and t.currency <> 'USD')  -- 011: hand-added non-USD rows are rated by hand only
  union
  select 'USD', m.target
  from (select distinct mm.month,
               least((mm.month + interval '1 month - 1 day')::date, today) as target
        from (select date_trunc('month', t.occurred_at at time zone 'Africa/Cairo')::date as month
              from public.transactions t) mm) m
  where not exists (
    select 1 from public.fx_rates f
    where f.currency = 'USD' and f.month = m.month
      and (f.source = 'manual' or (f.updated_at at time zone 'Africa/Cairo')::date >= m.target))
  ) q
  where q.day >= api_first_day
  order by 1, 2;
end $$;
revoke all on function public.pending_fx_dates(text) from public, authenticated;
grant execute on function public.pending_fx_dates(text) to anon;

-- ---------- set_fx_rates: 007 plus "never touch manual non-USD rows" ----------
create or replace function public.set_fx_rates(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Africa/Cairo')::date;
  x jsonb; cur text; d date; r numeric; n int;
  n_rows int := 0; n_months int := 0;
begin
  if coalesce(p->>'token', '') = ''
     or p->>'token' is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  if jsonb_typeof(p->'rates') is distinct from 'array' or jsonb_array_length(p->'rates') > 1000 then
    raise exception 'rates must be an array of at most 1000 items';
  end if;

  -- Validate everything first.
  for x in select e from jsonb_array_elements(p->'rates') e loop
    if jsonb_typeof(x) is distinct from 'object'
       or coalesce(x->>'currency', '') !~ '^[A-Z]{3}$' or x->>'currency' = 'EGP'
       or coalesce(x->>'day', '') !~ '^\d{4}-\d{2}-\d{2}$'
       or jsonb_typeof(x->'egp_per_unit') is distinct from 'number' then
      raise exception 'bad rate item';
    end if;
    d := (x->>'day')::date;  -- an impossible date (e.g. 2026-02-30) raises here
    r := (x->>'egp_per_unit')::numeric;
    if d > today then
      raise exception 'rate day is in the future';
    end if;
    -- USD bounds from the task; other currencies (e.g. JPY < 1 EGP, KWD > 100 EGP) get wider ones.
    if (x->>'currency' = 'USD' and r not between 1 and 1000)
       or (x->>'currency' <> 'USD' and r not between 0.001 and 10000) then
      raise exception 'rate out of range';
    end if;
  end loop;

  for x in select e from jsonb_array_elements(p->'rates') e loop
    cur := x->>'currency';
    d := (x->>'day')::date;
    r := round((x->>'egp_per_unit')::numeric, 8);  -- fx_rate / egp_per_unit are numeric(18,8)

    -- fx_rate is null: never touches a row that already has a rate, so manual wins.
    update public.transactions t set fx_rate = r, fx_source = 'api'
    where t.currency = cur and t.fx_rate is null
      and (t.occurred_at at time zone 'Africa/Cairo')::date = d
      and not (t.source = 'manual' and t.currency <> 'USD');  -- 011: hand-added non-USD rows are rated by hand only
    get diagnostics n = row_count;
    n_rows := n_rows + n;

    if d = today or extract(day from d + 1) = 1 then
      insert into public.fx_rates as f (currency, month, egp_per_unit, source)
      values (cur, date_trunc('month', d)::date, r, 'api')
      on conflict (currency, month) do update
        set egp_per_unit = excluded.egp_per_unit, source = 'api'
        where f.source <> 'manual';
      get diagnostics n = row_count;
      n_months := n_months + n;
    end if;
  end loop;

  return jsonb_build_object('rows_filled', n_rows, 'months_set', n_months);
end $$;
revoke all on function public.set_fx_rates(jsonb) from public, authenticated;
grant execute on function public.set_fx_rates(jsonb) to anon;

-- ---------- ingest: 008 body; display_name only when it passes 010's check ----------
create or replace function ingest(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_sms int; n_tx int; n_m int;
begin
  if coalesce(p->>'token', '') = ''
     or p->>'token' is distinct from (select value from private.config where key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  if p ? 'seed' and not exists (select 1 from categories) then
    insert into categories (id, name, type)
      select x->>0, x->>1, x->>2 from jsonb_array_elements(p->'seed'->'categories') x;
    insert into rules (priority, pattern, category_id, note)
      select (x->>0)::int, x->>1, x->>2, x->>3 from jsonb_array_elements(p->'seed'->'rules') x;
  end if;

  insert into accounts (id, bank, type)
    select x->>'account_id', x->>'bank', x->>'type' from jsonb_array_elements(coalesce(p->'accounts','[]')) x
  on conflict (id) do nothing;

  insert into raw_sms (id, received_at, sender, body, parsed)
    select x->>'sms_id', (x->>'datetime')::timestamptz, x->>'sender', x->>'text', (x->>'parsed')::boolean
    from jsonb_array_elements(coalesce(p->'sms','[]')) x
  on conflict (id) do nothing;
  get diagnostics n_sms = row_count;

  -- 011: display_name = the id only when it passes merchants_display_name_check (010); else null.
  insert into merchants (id, display_name)
    select distinct y.mid,
           case when char_length(y.mid) <= 80 and y.mid = btrim(y.mid) and y.mid !~ '[[:cntrl:]]'
                then y.mid end
    from jsonb_array_elements(coalesce(p->'tx','[]')) x
    cross join lateral (select x->>'merchant_id' as mid) y
    where coalesce(y.mid,'') <> ''
  on conflict (id) do nothing;
  get diagnostics n_m = row_count;

  insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id)
    select x->>'tx_id', (x->>'datetime')::timestamptz, x->>'bank', x->>'account_id', x->>'kind',
           x->>'currency', (x->>'amount')::numeric, nullif(x->>'merchant_id','')
    from jsonb_array_elements(coalesce(p->'tx','[]')) x
  on conflict (id) do nothing;
  get diagnostics n_tx = row_count;

  if p ? 'subscriptions' then
    delete from subscriptions where true;
    insert into subscriptions (id, merchant_id, cycle, per_cycle, currency, amount, monthly_cost, account_id,
                               first_charge, last_charge, next_renewal, status, charges, previous_price)
      select x->>'id', x->>'merchant_id', x->>'cycle', (x->>'per_cycle')::int, x->>'currency', (x->>'amount')::numeric,
             (x->>'monthly_cost')::numeric, x->>'account_id', (x->>'first_charge')::date, (x->>'last_charge')::date,
             nullif(x->>'next_renewal','')::date, x->>'status', (x->>'charges')::int, nullif(x->>'previous_price','')::numeric
      from jsonb_array_elements(p->'subscriptions') x;
  end if;

  return jsonb_build_object('sms_added', n_sms, 'tx_added', n_tx, 'merchants_added', n_m);
end $$;
revoke all on function ingest(jsonb) from public, authenticated;
grant execute on function ingest(jsonb) to anon;
$sql11$;
  perform set_config('live_check.applied', current_setting('live_check.applied') || ' 011:embedded', true);
end $mig$;

-- ---------- made-up fixtures ----------
insert into private.config (key, value) values
  ('owner_uid', '00000000-0000-4000-8000-00000000a001'), ('ingest_token', 'zztest-token-not-real')
on conflict (key) do update set value = excluded.value;
insert into categories (id, name, type) values
  ('uncategorised', 'Uncategorised', 'expense'), ('zz_test_a', 'ZZTEST Category A', 'expense'),
  ('zz_test_inc', 'ZZTEST Income', 'income'), ('zz_test_cash', 'ZZTEST Cash', 'cash')
on conflict (id) do nothing;
update categories set name_ar = 'ZZTEST فئة', color = 1 where id like 'zz_test_%';
insert into tags (id, name, name_ar, color, disabled) values ('zztest-tag-1', 'ZZTEST Tag 1', 'ZZTEST وسم 1', 1, false);
insert into accounts (id, bank, type) values ('ZZTEST:0001', 'CIB', 'credit card'), ('ZZTEST:0002', 'HSBC', 'debit card')
on conflict (id) do nothing;
insert into merchants (id, display_name) values ('ZZTEST SHOP 1', 'ZZTEST SHOP 1'), ('ZZTEST SHOP 2', 'ZZTEST SHOP 2'),
  ('ZZTEST RV', 'ZZTEST RV'), ('ZZTEST RV2', 'ZZTEST RV2');
update merchants set category_id = 'uncategorised', category_source = 'none' where id like 'ZZTEST %';

-- SMS rows: s1/s2 guard tests, sms-3 views (2000-03), rv-s1 v_review (2000-08)
insert into raw_sms (id, received_at, sender, body, parsed)
  select id, '2000-09-10 10:00+00', 'ZZTEST', 'Fake SMS ' || id, true from unnest(array['zztest-s1','zztest-s2','zztest-sms-3','zztest-rv-s1']) id;
insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id, category_override) values
  ('zztest-s1', '2000-09-10 10:00+00', 'CIB', 'ZZTEST:0001', 'charge', 'EGP', 10, 'ZZTEST SHOP 1', null),
  ('zztest-s2', '2000-09-10 10:00+00', 'CIB', 'ZZTEST:0001', 'charge', 'USD', 10, null, null),
  ('zztest-sms-3', '2000-03-10 10:00+00', 'CIB', 'ZZTEST:0001', 'charge', 'EGP', 50, null, 'zz_test_a'),
  ('zztest-rv-s1', '2000-08-10 10:00+00', 'CIB', 'ZZTEST:0001', 'charge', 'EGP', 100, 'ZZTEST RV', null);
-- manual rows (bank is set by the trigger): m1..m6 edit targets, mv-* views 2000-03, rv-* review 2000-08
insert into transactions (id, source, kind, currency, occurred_at, amount, description, category_override, account_id, merchant_id, fx_rate, fx_source)
  select id, 'manual', kind, cur, ts::timestamptz, amt, 'ZZTEST', cat, acct, merch, rate::numeric, case when rate is not null then 'manual' end
  from (values
    ('zztest-m1', 'charge', 'EGP', '2000-09-10 10:00+00', 10, 'zz_test_a', 'ZZTEST:0001', null, null),
    ('zztest-m2', 'cash_expense', 'EGP', '2000-09-10 10:00+00', 10, 'zz_test_a', null, null, null),
    ('zztest-m3', 'charge', 'USD', '2000-09-10 10:00+00', 10, 'zz_test_a', 'ZZTEST:0001', null, null),
    ('zztest-m5', 'atm', 'EGP', '2000-09-10 10:00+00', 10, null, 'ZZTEST:0001', null, null),
    ('zztest-m6', 'charge', 'EGP', '2000-09-10 10:00+00', 10, 'zz_test_a', 'ZZTEST:0001', null, null),
    ('zztest-mv-charge', 'charge', 'EGP', '2000-03-12 10:00+00', 100, 'zz_test_a', 'ZZTEST:0001', null, null),
    ('zztest-mv-refund', 'refund', 'EGP', '2000-03-12 10:00+00', 20, 'zz_test_a', 'ZZTEST:0001', null, null),
    ('zztest-mv-cash', 'cash_expense', 'EGP', '2000-03-12 10:00+00', 30, 'zz_test_a', null, null, null),
    ('zztest-mv-usd', 'charge', 'USD', '2000-03-12 10:00+00', 4, 'zz_test_a', 'ZZTEST:0001', null, 50),
    ('zztest-mv-usdp', 'charge', 'USD', '2000-03-12 10:00+00', 10, 'zz_test_a', 'ZZTEST:0001', null, null),
    ('zztest-mv-atm', 'atm', 'EGP', '2000-03-12 10:00+00', 200, null, 'ZZTEST:0001', null, null),
    ('zztest-mv-sal', 'salary', 'EGP', '2000-03-12 10:00+00', 5000, null, 'ZZTEST:0001', null, null),
    ('zztest-mv-xin', 'xfer_in', 'EGP', '2000-03-12 10:00+00', 700, null, 'ZZTEST:0001', null, null),
    ('zztest-mv-xout', 'xfer_out', 'EGP', '2000-03-12 10:00+00', 1000, null, 'ZZTEST:0001', null, null),
    ('zztest-mv-repay', 'card_payment', 'EGP', '2000-03-12 10:00+00', 300, null, 'ZZTEST:0001', null, null),
    ('zztest-rv-m1', 'charge', 'EGP', '2000-08-12 10:00+00', 40, 'zz_test_a', 'ZZTEST:0001', 'ZZTEST RV', null),
    ('zztest-rv-m2', 'refund', 'EGP', '2000-08-12 10:00+00', 5, 'zz_test_a', 'ZZTEST:0001', 'ZZTEST RV', null),
    ('zztest-rv2-m', 'charge', 'EGP', '2000-08-12 10:00+00', 9, 'zz_test_a', 'ZZTEST:0001', 'ZZTEST RV2', null)
  ) v(id, kind, cur, ts, amt, cat, acct, merch, rate);
insert into transaction_tags (transaction_id, tag_id) values ('zztest-m6', 'zztest-tag-1');

-- ---------- check harness (as in 009_010_check.sql) ----------
create temp table rls_results (n serial, check_name text, result text, detail text);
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
-- short callers: o = owner, x = non-owner authenticated, a = anon, s = session role (postgres)
create function pg_temp.o(n text, q text, e text) returns void language sql as
  $f$ select pg_temp.chk(n, 'authenticated', '00000000-0000-4000-8000-00000000a001', q, e) $f$;
create function pg_temp.x(n text, q text, e text) returns void language sql as
  $f$ select pg_temp.chk(n, 'authenticated', '00000000-0000-4000-8000-00000000b002', q, e) $f$;
create function pg_temp.a(n text, q text, e text) returns void language sql as
  $f$ select pg_temp.chk(n, 'anon', null, q, e) $f$;
create function pg_temp.s(n text, q text, e text) returns void language sql as
  $f$ select pg_temp.chk(n, null, null, q, e) $f$;
-- SQL builders: ins = one manual-row insert (count of rows matching p_where), upd = update one row by id
create function pg_temp.ins(p_kind text, p_cur text default 'EGP', p_cat text default null, p_acct text default 'ZZTEST:0001',
    p_merch text default null, p_rate numeric default null, p_rsrc text default null, p_amt numeric default 10,
    p_when text default '2000-09-10 10:00+00', p_desc text default 'ZZTEST row', p_src text default 'manual',
    p_bank text default 'CIB', p_where text default 'true') returns text language sql as $f$
  select format('with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description,
    category_override, account_id, merchant_id, fx_rate, fx_source) values (%L, %L, %L, %L, %L::timestamptz, %L, %L, %L, %L, %L, %L, %L)
    returning *) select count(*) from i where %s', p_src, p_bank, p_kind, p_cur, p_when, p_amt, p_desc, p_cat, p_acct, p_merch, p_rate, p_rsrc, p_where) $f$;
create function pg_temp.upd(p_id text, p_set text) returns text language sql as
  $f$ select format('with u as (update transactions set %s where id = %L returning 1) select count(*) from u', p_set, p_id) $f$;

-- ---------- checks ----------
do $$
declare
  tok constant text := 'zztest-token-not-real';
  spend constant text[] := array['charge','refund','cash_expense'];
  r record; k text; c text; rel text; pay jsonb; mids text[];
  ids constant text := 'select count(*) from transactions where id like ''zztest%''';
begin
  -- 1. rows that exist live must already fit the new shape (086 expects 0)
  perform pg_temp.s('011 existing manual rows fit the new transactions_manual_shape', $q$select count(*) from public.transactions
    where source = 'manual' and id not like 'zztest%' and not (
      amount > 0 and btrim(coalesce(description,'')) <> ''
      and kind in ('charge','refund','cash_expense','atm','xfer_out','xfer_in','salary','card_payment')
      and currency ~ '^[A-Z]{3}$'
      and ((bank = 'cash' and account_id is null and kind = 'cash_expense')
           or (account_id is not null and kind <> 'cash_expense'))
      and (kind not in ('charge','refund','cash_expense') or category_override is not null))$q$, 'zero');

  -- 2. owner inserts: every kind x (EGP, USD pending, USD hand rate); cash expense has no account
  foreach k in array spend || array['atm','xfer_out','xfer_in','salary','card_payment'] loop
    foreach c in array array['EGP','USD','USD@50'] loop
      perform pg_temp.o('owner insert ' || k || ' ' || c, pg_temp.ins(k, left(c, 3), case when k = any(spend) then 'zz_test_a' end,
        case when k <> 'cash_expense' then 'ZZTEST:0001' end, p_rate => case when c = 'USD@50' then 50 end,
        p_rsrc => case when c = 'USD@50' then 'manual' end), 'positive');
    end loop;
  end loop;
  for r in select * from (values
    ('bank sent HSBC with a CIB account is stored as CIB', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_bank => 'HSBC', p_where => $w$bank = 'CIB'$w$)),
    ('bank sent cash with an account is stored as the account bank', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_bank => 'cash', p_where => $w$bank = 'CIB'$w$)),
    ('account bank HSBC is stored', pg_temp.ins('xfer_out', p_acct => 'ZZTEST:0002', p_where => $w$bank = 'HSBC'$w$)),
    ('cash expense with a wrong bank is stored as cash', pg_temp.ins('cash_expense', 'EGP', 'zz_test_a', null, p_bank => 'CIB', p_where => $w$bank = 'cash'$w$)),
    ('charge with an existing merchant', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_merch => 'ZZTEST SHOP 1')),
    ('flow kind with an existing merchant', pg_temp.ins('salary', p_merch => 'ZZTEST SHOP 1')),
    ('flow kind with an existing category', pg_temp.ins('atm', p_cat => 'zz_test_cash')),
    ('flow kind with an income category', pg_temp.ins('salary', p_cat => 'zz_test_inc')),
    ('flow kind with a spending category', pg_temp.ins('xfer_out', p_cat => 'zz_test_a')),
    ('dated now (today in Cairo)', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_when => now()::text)),
    ('foreign cash expense, hand rate', pg_temp.ins('cash_expense', 'EUR', 'zz_test_a', null, p_rate => 33, p_rsrc => 'manual')),
    ('foreign cash expense, rate pending', pg_temp.ins('cash_expense', 'EUR', 'zz_test_a', null)),
    ('foreign non-USD charge, rate pending', pg_temp.ins('charge', 'EUR', 'zz_test_a')),
    ('description of 200 chars', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_desc => repeat('x', 200))),
    ('with a tag added in the same statement', $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override, account_id)
       values ('manual', 'CIB', 'charge', 'EGP', '2000-09-10 10:00+00', 10, 'ZZTEST tag', 'zz_test_a', 'ZZTEST:0001') returning id),
       t as (insert into transaction_tags (transaction_id, tag_id) select id, 'zztest-tag-1' from i returning 1) select count(*) from t$q$)
  ) v(n, q) loop perform pg_temp.o('owner insert ok: ' || r.n, r.q, 'positive'); end loop;
  perform pg_temp.o('owner tags an existing manual row', $q$with t as (insert into transaction_tags (transaction_id, tag_id) values ('zztest-m1', 'zztest-tag-1') returning 1) select count(*) from t$q$, 'positive');

  -- 3. owner inserts that must fail, with the exact SQLSTATE
  for r in select * from (values
    ('source sms', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_src => 'sms'), '42501'),
    ('kind declined', pg_temp.ins('declined', 'EGP', 'zz_test_a'), '23514'),
    ('future date', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_when => (now() + interval '2 days')::text), 'P0001'),
    ('amount 0', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_amt => 0), '23514'),
    ('amount -5', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_amt => -5), '23514'),
    ('blank description', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_desc => '  '), '23514'),
    ('null description', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_desc => null), '23514'),
    ('description of 201 chars', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_desc => repeat('x', 201)), '23514'),
    ('merchant not in merchants', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_merch => 'ZZTEST NO SUCH'), '23503'),
    ('account not in accounts (bank null)', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_acct => 'ZZTEST:9999'), '23502'),
    ('cash expense with an account', pg_temp.ins('cash_expense', 'EGP', 'zz_test_a'), '23514'),
    ('charge without an account (cash bank)', pg_temp.ins('charge', 'EGP', 'zz_test_a', null, p_bank => 'cash'), '23514'),
    ('atm without an account', pg_temp.ins('atm', p_acct => null), '23514'),
    ('fx_source api', pg_temp.ins('charge', 'USD', 'zz_test_a', p_rate => 50, p_rsrc => 'api'), '42501'),
    ('rate on an EGP row', pg_temp.ins('charge', 'EGP', 'zz_test_a', p_rate => 50, p_rsrc => 'manual'), '23514'),
    ('rate without source', pg_temp.ins('charge', 'USD', 'zz_test_a', p_rate => 50), '23514'),
    ('source without rate', pg_temp.ins('charge', 'USD', 'zz_test_a', p_rsrc => 'manual'), '23514'),
    ('rate 0', pg_temp.ins('charge', 'USD', 'zz_test_a', p_rate => 0, p_rsrc => 'manual'), '23514'),
    ('charge without category', pg_temp.ins('charge'), '42501'),
    ('refund without category', pg_temp.ins('refund'), '42501'),
    ('cash expense without category', pg_temp.ins('cash_expense', p_acct => null), '42501'),
    ('charge with an income category', pg_temp.ins('charge', 'EGP', 'zz_test_inc'), '42501'),
    ('refund with a cash category', pg_temp.ins('refund', 'EGP', 'zz_test_cash'), '42501'),
    ('cash expense with a transfer-like income category', pg_temp.ins('cash_expense', 'EGP', 'zz_test_inc', null), '42501'),
    ('charge with a missing category', pg_temp.ins('charge', 'EGP', 'zz_test_nope'), '42501'),
    ('flow kind with a missing category', pg_temp.ins('atm', p_cat => 'zz_test_nope'), '23503'),
    ('lowercase currency', pg_temp.ins('charge', 'usd', 'zz_test_a'), '23514'),
    ('currency with a digit', pg_temp.ins('charge', 'US1', 'zz_test_a'), '23514'),
    ('explicit id (no grant on id)', $q$insert into transactions (id, source, bank, kind, currency, occurred_at, amount, description, category_override, account_id)
       values ('zztest-x', 'manual', 'CIB', 'charge', 'EGP', '2000-09-10 10:00+00', 10, 'ZZTEST', 'zz_test_a', 'ZZTEST:0001')$q$, '42501')
  ) v(n, q, e) loop perform pg_temp.o('owner insert rejected: ' || r.n, r.q, 'state:' || r.e); end loop;

  -- 4. owner edits of manual rows (order matters; m1 ends as an EGP charge in zz_test_a)
  for r in select * from (values
    ('m1 kind refund', 'zztest-m1', $w$kind = 'refund'$w$, 'positive'),
    ('m1 kind charge', 'zztest-m1', $w$kind = 'charge'$w$, 'positive'),
    ('m1 account to HSBC', 'zztest-m1', $w$account_id = 'ZZTEST:0002'$w$, 'positive'),
    ('m1 currency USD', 'zztest-m1', $w$currency = 'USD'$w$, 'positive'),
    ('m1 hand rate', 'zztest-m1', $w$fx_rate = 50, fx_source = 'manual'$w$, 'positive'),
    ('m1 currency EGP while rated', 'zztest-m1', $w$currency = 'EGP'$w$, 'state:23514'),
    ('m1 merchant set', 'zztest-m1', $w$merchant_id = 'ZZTEST SHOP 1'$w$, 'positive'),
    ('m1 merchant cleared', 'zztest-m1', $w$merchant_id = null$w$, 'positive'),
    ('m1 rate cleared (pending)', 'zztest-m1', $w$fx_rate = null, fx_source = null$w$, 'positive'),
    ('m1 currency EGP', 'zztest-m1', $w$currency = 'EGP'$w$, 'positive'),
    ('m1 to atm with no category', 'zztest-m1', $w$kind = 'atm', category_override = null$w$, 'positive'),
    ('m1 atm with an income category', 'zztest-m1', $w$category_override = 'zz_test_inc'$w$, 'positive'),
    ('m1 back to charge with spending category', 'zztest-m1', $w$kind = 'charge', category_override = 'zz_test_a'$w$, 'positive'),
    ('m1 dated now', 'zztest-m1', $w$occurred_at = now()$w$, 'positive'),
    ('m1 account HSBC again, bank follows', 'zztest-m1', $w$account_id = 'ZZTEST:0002'$w$, 'positive'),
    ('m1 account removed', 'zztest-m1', $w$account_id = null$w$, 'state:23514'),
    ('m1 kind cash_expense with account', 'zztest-m1', $w$kind = 'cash_expense'$w$, 'state:23514'),
    ('m1 kind declined', 'zztest-m1', $w$kind = 'declined'$w$, 'state:23514'),
    ('m1 unknown kind', 'zztest-m1', $w$kind = 'foo'$w$, 'state:23514'),
    ('m1 lowercase currency', 'zztest-m1', $w$currency = 'usd'$w$, 'state:23514'),
    ('m1 amount 0', 'zztest-m1', $w$amount = 0$w$, 'state:23514'),
    ('m1 amount -1', 'zztest-m1', $w$amount = -1$w$, 'state:23514'),
    ('m1 blank description', 'zztest-m1', $w$description = '  '$w$, 'state:23514'),
    ('m1 rate on EGP row', 'zztest-m1', $w$fx_rate = 50, fx_source = 'manual'$w$, 'state:23514'),
    ('m1 category cleared', 'zztest-m1', $w$category_override = null$w$, 'state:42501'),
    ('m1 income category', 'zztest-m1', $w$category_override = 'zz_test_inc'$w$, 'state:42501'),
    ('m1 cash category', 'zztest-m1', $w$category_override = 'zz_test_cash'$w$, 'state:42501'),
    ('m1 missing category', 'zztest-m1', $w$category_override = 'zz_test_nope'$w$, 'state:42501'),
    ('m1 source sms (no grant)', 'zztest-m1', $w$source = 'sms'$w$, 'state:42501'),
    ('m1 bank (no grant)', 'zztest-m1', $w$bank = 'cash'$w$, 'state:42501'),
    ('m1 future date', 'zztest-m1', $w$occurred_at = now() + interval '2 days'$w$, 'state:P0001'),
    ('m1 merchant not in merchants', 'zztest-m1', $w$merchant_id = 'ZZTEST NO SUCH'$w$, 'state:23503'),
    ('m1 account not in accounts (bank null)', 'zztest-m1', $w$account_id = 'ZZTEST:9999'$w$, 'state:23502'),
    ('m5 atm with no category to charge', 'zztest-m5', $w$kind = 'charge'$w$, 'state:42501'),
    ('m5 atm with a missing category', 'zztest-m5', $w$category_override = 'zz_test_nope'$w$, 'state:23503'),
    ('m5 atm to salary', 'zztest-m5', $w$kind = 'salary'$w$, 'positive'),
    ('m5 salary with a cash category', 'zztest-m5', $w$category_override = 'zz_test_cash'$w$, 'positive'),
    ('m2 cash expense gets an account', 'zztest-m2', $w$account_id = 'ZZTEST:0001'$w$, 'state:23514'),
    ('m2 cash expense to charge, no account', 'zztest-m2', $w$kind = 'charge'$w$, 'state:23514'),
    ('m2 cash expense to USD', 'zztest-m2', $w$currency = 'USD'$w$, 'positive'),
    ('m2 foreign cash expense hand rate', 'zztest-m2', $w$fx_rate = 50, fx_source = 'manual'$w$, 'positive'),
    ('m3 rate without source', 'zztest-m3', $w$fx_rate = 50$w$, 'state:23514'),
    ('m3 rate with source', 'zztest-m3', $w$fx_rate = 50, fx_source = 'manual'$w$, 'positive')
  ) v(n, id, setc, e) loop perform pg_temp.o('owner edit ' || r.n, pg_temp.upd(r.id, r.setc), r.e); end loop;
  perform pg_temp.s('011 m1 bank followed the account (HSBC)', $q$select count(*) from transactions where id = 'zztest-m1' and bank = 'HSBC'$q$, 'positive');
  perform pg_temp.s('011 m2 is still cash with no account', $q$select count(*) from transactions where id = 'zztest-m2' and bank = 'cash' and account_id is null$q$, 'positive');

  -- 5. SMS rows: only category, note and rate can change; no delete
  for r in select * from (values
    ('category', 'zztest-s1', $w$category_override = 'zz_test_a'$w$, 'positive'),
    ('note', 'zztest-s1', $w$note = 'ZZTEST note'$w$, 'positive'),
    ('rate', 'zztest-s2', $w$fx_rate = 50, fx_source = 'manual'$w$, 'positive'),
    ('kind', 'zztest-s1', $w$kind = 'refund'$w$, 'state:P0001'),
    ('amount', 'zztest-s1', $w$amount = 11$w$, 'state:P0001'),
    ('account', 'zztest-s1', $w$account_id = 'ZZTEST:0002'$w$, 'state:P0001'),
    ('date', 'zztest-s1', $w$occurred_at = now()$w$, 'state:P0001'),
    ('currency', 'zztest-s1', $w$currency = 'USD'$w$, 'state:P0001'),
    ('merchant_id changed', 'zztest-s1', $w$merchant_id = 'ZZTEST SHOP 2'$w$, 'state:P0001'),
    ('merchant_id cleared', 'zztest-s1', $w$merchant_id = null$w$, 'state:P0001'),
    ('description', 'zztest-s1', $w$description = 'x'$w$, 'state:P0001'),
    ('source to manual (no grant)', 'zztest-s1', $w$source = 'manual'$w$, 'state:42501'),
    ('bank (no grant)', 'zztest-s1', $w$bank = 'HSBC'$w$, 'state:42501')
  ) v(n, id, setc, e) loop perform pg_temp.o('owner edit SMS row ' || r.n, pg_temp.upd(r.id, r.setc), r.e); end loop;
  perform pg_temp.o('owner cannot delete an SMS row', $q$with d as (delete from transactions where id = 'zztest-s1' returning 1) select count(*) from d$q$, 'zero');
  perform pg_temp.o('owner deletes a manual row', $q$with d as (delete from transactions where id = 'zztest-m6' returning 1) select count(*) from d$q$, 'positive');
  perform pg_temp.s('011 deleting a manual row removed its tag link', $q$select count(*) from transaction_tags where transaction_id = 'zztest-m6'$q$, 'zero');

  -- 6. non-owner and anon: nothing (the owner control proves the rows are there)
  perform pg_temp.o('owner sees the fixture rows', ids, 'positive');
  for r in select * from (values
    ('insert', pg_temp.ins('charge', 'EGP', 'zz_test_a'), 'denied', 'denied'),
    ('update', pg_temp.upd('zztest-m1', $w$note = 'x'$w$), 'zero_or_denied', 'denied'),
    ('update SMS row', pg_temp.upd('zztest-s1', $w$note = 'x'$w$), 'zero_or_denied', 'denied'),
    ('delete', $q$with d as (delete from transactions where id = 'zztest-m1' returning 1) select count(*) from d$q$, 'zero_or_denied', 'denied'),
    ('select', ids, 'zero_or_denied', 'denied'),
    ('add a tag to a manual row', $q$insert into transaction_tags (transaction_id, tag_id) values ('zztest-m3', 'zztest-tag-1')$q$, 'denied', 'denied')
  ) v(n, q, ex, ea) loop
    perform pg_temp.x('non-owner ' || r.n, r.q, r.ex);
    perform pg_temp.a('anon ' || r.n, r.q, r.ea);
  end loop;

  -- 7. v_review counts SMS rows only (merchant RV: one SMS charge 100; manual 40 charge and 5 refund must not show)
  perform pg_temp.o('v_review: manual rows do not change tx_count, total_egp, last_seen, example_sms', $q$select count(*) from v_review
    where merchant_id = 'ZZTEST RV' and tx_count = 1 and total_egp = 100 and last_seen = '2000-08-10'
      and example_sms = 'Fake SMS zztest-rv-s1'$q$, 'positive');
  perform pg_temp.o('v_review: a merchant with only manual rows is absent', $q$select count(*) from v_review where merchant_id = 'ZZTEST RV2'$q$, 'zero');

  -- 8. views, month 2000-03: SMS charge 50 + manual rows (charge 100, refund 20, cash 30, USD 4 at 50, USD 10 pending, flows)
  perform pg_temp.s('v_monthly_totals spending columns', $q$select count(*) from v_monthly_totals where month = '2000-03'
    and card_egp = 150 and foreign_egp = 200 and foreign_count = 1 and cash_spent_egp = 30 and refunds_egp = 20
    and spent_egp = 360 and tx_count = 4$q$, 'positive');
  perform pg_temp.s('v_monthly_totals flow columns (atm, salary, xfer_in/out, card_payment)', $q$select count(*) from v_monthly_totals
    where month = '2000-03' and cash_withdrawn_egp = 200 and salary_egp = 5000 and transfers_in_egp = 700
      and transfers_out_egp = 1000 and card_repayments_egp = 300$q$, 'positive');
  perform pg_temp.s('v_monthly_totals foreign pending row', $q$select count(*) from v_monthly_totals where month = '2000-03'
    and foreign_pending_count = 1 and (foreign_pending->>'USD')::numeric = 10$q$, 'positive');
  perform pg_temp.s('v_spending excludes flow kinds, pending foreign row', $q$select count(*) from v_spending
    where id like 'zztest-mv-%' and (kind not in ('charge','refund','cash_expense') or amount_egp is null)$q$, 'zero');
  perform pg_temp.s('v_spending has the 4 rated manual spending rows', $q$select (count(*) = 4)::int from v_spending where id like 'zztest-mv-%'$q$, 'positive');
  perform pg_temp.s('v_transactions: manual atm uses the cash category', $q$select count(*) from v_transactions where id = 'zztest-mv-atm' and category_id = 'cash'$q$, 'positive');

  -- 9. ingest(): SMS rows still inserted, duplicates skipped; display_name only when it passes 010's check (074 finding)
  mids := array['ZZTEST' || repeat('X', 75), 'ZZTEST' || repeat('Y', 74), 'ZZTEST' || chr(1) || 'CTRL', ' ZZTEST LEAD'];  -- 81, 80 chars, control char, leading space
  pay := jsonb_build_object('token', tok,
    'accounts', jsonb_build_array(jsonb_build_object('account_id', 'ZZTEST:0003', 'bank', 'CIB', 'type', 'credit card')),
    'sms', (select jsonb_agg(jsonb_build_object('sms_id', 'zztest-i' || g, 'datetime', '2000-10-10T10:00:00+00:00', 'sender', 'ZZTEST', 'text', 'Fake SMS', 'parsed', true)) from generate_series(1, 4) g),
    'tx', (select jsonb_agg(jsonb_build_object('tx_id', 'zztest-i' || g, 'datetime', '2000-10-10T10:00:00+00:00', 'bank', 'CIB', 'account_id', 'ZZTEST:0003',
           'kind', 'charge', 'currency', 'EGP', 'amount', 10, 'merchant_id', mids[g])) from generate_series(1, 4) g));
  perform pg_temp.a('ingest inserts 4 SMS, 4 transactions, 4 merchants (81-char id does not fail the sync)',
    format($q$select (public.ingest(%L::jsonb) = '{"sms_added":4,"tx_added":4,"merchants_added":4}'::jsonb)::int$q$, pay), 'positive');
  perform pg_temp.s('ingest: 81-char merchant id has display_name null', format($q$select count(*) from merchants where id = %L and display_name is null$q$, mids[1]), 'positive');
  perform pg_temp.s('ingest: 80-char merchant id keeps display_name = id', format($q$select count(*) from merchants where id = %L and display_name = id$q$, mids[2]), 'positive');
  perform pg_temp.s('ingest: control-char id has display_name null', format($q$select count(*) from merchants where id = %L and display_name is null$q$, mids[3]), 'positive');
  perform pg_temp.s('ingest: id with a leading space has display_name null', format($q$select count(*) from merchants where id = %L and display_name is null$q$, mids[4]), 'positive');
  perform pg_temp.s('ingest: the 4 transactions are stored with their merchants', $q$select (count(*) = 4)::int from transactions where id like 'zztest-i%' and merchant_id is not null and source = 'sms'$q$, 'positive');
  perform pg_temp.a('ingest again skips every duplicate', format($q$select (public.ingest(%L::jsonb) = '{"sms_added":0,"tx_added":0,"merchants_added":0}'::jsonb)::int$q$, pay), 'positive');
  foreach rel in array array['zztest-wrong', ''] loop
    perform pg_temp.a('ingest token ' || to_json(rel)::text || ' raises', format($q$select public.ingest(jsonb_build_object('token', %L::text))->>'tx_added'$q$, rel), 'raises');
  end loop;
  perform pg_temp.a('ingest without token raises', $q$select public.ingest('{}'::jsonb)->>'tx_added'$q$, 'raises');
  perform pg_temp.s('ingest is not executable by authenticated, is by anon', $q$select (has_function_privilege('authenticated', 'public.ingest(jsonb)', 'execute')
    or not has_function_privilege('anon', 'public.ingest(jsonb)', 'execute'))::int$q$, 'zero');

  -- 10. FX RPCs. Window 2025-02-09..13: real rows there are removed (rolled back), so results are exact.
  delete from transactions where occurred_at >= '2025-02-09' and occurred_at < '2025-02-14';
  insert into raw_sms (id, received_at, sender, body, parsed) values ('zztest-fx-s-eur', '2025-02-12 10:00+00', 'ZZTEST', 'Fake SMS', true);
  insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, category_override)
    values ('zztest-fx-s-eur', '2025-02-12 10:00+00', 'CIB', 'ZZTEST:0001', 'charge', 'EUR', 10, 'zz_test_a');
  insert into transactions (id, source, kind, currency, occurred_at, amount, description, category_override, account_id, fx_rate, fx_source) values
    ('zztest-fx-m-usd', 'manual', 'charge', 'USD', '2025-02-10 10:00+00', 10, 'ZZTEST', 'zz_test_a', 'ZZTEST:0001', null, null),
    ('zztest-fx-m-eur', 'manual', 'charge', 'EUR', '2025-02-11 10:00+00', 10, 'ZZTEST', 'zz_test_a', 'ZZTEST:0001', null, null),
    ('zztest-fx-m-usdh', 'manual', 'charge', 'USD', '2025-02-10 10:00+00', 10, 'ZZTEST', 'zz_test_a', 'ZZTEST:0001', 40, 'manual'),
    ('zztest-fx-m-eurh', 'manual', 'charge', 'EUR', '2025-02-11 10:00+00', 10, 'ZZTEST', 'zz_test_a', 'ZZTEST:0001', 70, 'manual');
  perform pg_temp.a('pending_fx_dates lists the pending manual USD row', format($q$select count(*) from public.pending_fx_dates(%L) where currency = 'USD' and day = '2025-02-10'$q$, tok), 'positive');
  perform pg_temp.a('pending_fx_dates lists the pending SMS EUR row', format($q$select count(*) from public.pending_fx_dates(%L) where currency = 'EUR' and day = '2025-02-12'$q$, tok), 'positive');
  perform pg_temp.a('pending_fx_dates does NOT list the pending manual EUR row', format($q$select count(*) from public.pending_fx_dates(%L) where currency = 'EUR' and day = '2025-02-11'$q$, tok), 'zero');
  perform pg_temp.a('set_fx_rates fills 2 rows (manual USD, SMS EUR), skips manual EUR', format($q$select (public.set_fx_rates(%L::jsonb) = '{"rows_filled":2,"months_set":0}'::jsonb)::int$q$,
    '{"token":"zztest-token-not-real","rates":[{"currency":"USD","day":"2025-02-10","egp_per_unit":50},{"currency":"EUR","day":"2025-02-11","egp_per_unit":60},{"currency":"EUR","day":"2025-02-12","egp_per_unit":60}]}'), 'positive');
  for r in select * from (values
    ('manual USD pending row is rated by the API', 'zztest-fx-m-usd', $w$fx_rate = 50 and fx_source = 'api'$w$),
    ('SMS EUR row is rated by the API', 'zztest-fx-s-eur', $w$fx_rate = 60 and fx_source = 'api'$w$),
    ('manual EUR pending row stays pending', 'zztest-fx-m-eur', $w$fx_rate is null and fx_source is null and amount_egp is null$w$),
    ('hand-rated manual USD row is unchanged', 'zztest-fx-m-usdh', $w$fx_rate = 40 and fx_source = 'manual'$w$),
    ('hand-rated manual EUR row is unchanged', 'zztest-fx-m-eurh', $w$fx_rate = 70 and fx_source = 'manual'$w$)
  ) v(n, id, cond) loop perform pg_temp.s('set_fx_rates: ' || r.n, format('select count(*) from transactions where id = %L and %s', r.id, r.cond), 'positive'); end loop;
  foreach rel in array array['zztest-wrong', '', null] loop
    perform pg_temp.a('pending_fx_dates token ' || coalesce(to_json(rel)::text, 'null') || ' raises', format('select count(*) from public.pending_fx_dates(%L)', rel), 'raises');
  end loop;
  foreach rel in array array['{"token":"zztest-wrong","rates":[]}', '{"token":"","rates":[]}', '{"rates":[]}'] loop
    perform pg_temp.a('set_fx_rates ' || rel || ' raises', format('select (public.set_fx_rates(%L::jsonb)->>''rows_filled'')::int', rel), 'raises');
  end loop;
  perform pg_temp.s('FX RPCs: authenticated cannot execute, anon can', $q$select (has_function_privilege('authenticated', 'public.pending_fx_dates(text)', 'execute')
    or has_function_privilege('authenticated', 'public.set_fx_rates(jsonb)', 'execute')
    or not has_function_privilege('anon', 'public.pending_fx_dates(text)', 'execute')
    or not has_function_privilege('anon', 'public.set_fx_rates(jsonb)', 'execute'))::int$q$, 'zero');
  perform pg_temp.o('owner execute pending_fx_dates denied', format('select count(*) from public.pending_fx_dates(%L)', tok), 'denied');
  perform pg_temp.o('owner execute set_fx_rates denied', $q$select (public.set_fx_rates('{"token":"zztest-token-not-real","rates":[]}'::jsonb)->>'rows_filled')::int$q$, 'denied');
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
