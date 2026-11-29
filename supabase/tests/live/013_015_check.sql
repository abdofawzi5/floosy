-- Live check for migrations 013 (worth it, checkins), 014 (monthly letters), 015 (date-range tags), task 117.
-- Needs 003..010 live. 011 and 012 are embedded too (not live yet), then 013, 014, 015, all verbatim in order, each
-- skipped when already live. One transaction, never commits: the last DO block RAISES the report. Send as ONE
-- execute_sql query. Only made-up data: ZZTEST ids, fake uuids. Fixture dates are in 2000 (Cairo winter, UTC+2):
-- 2000-04 regret rows, 2000-01-09..13 tag-range edges. The real owner_uid is overwritten and real category_tags are
-- deleted inside the transaction only. Note for 015: design 125 wants one range per tag, 015 allows many; tested as written.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if not exists (select 1 from pg_constraint where conname = 'merchants_display_name_check') then
    raise exception 'live guard: 009/010 are not live (merchants_display_name_check missing); apply them first';
  end if;
end $g$;
do $mig$ begin
  if has_column_privilege('authenticated', 'public.transactions', 'merchant_id', 'UPDATE') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 011:live', true); return; end if;
  execute $sql011$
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
$sql011$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 011:embedded', true);
end $mig$;
do $mig$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'settings' and column_name = 'features') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 012:live', true); return; end if;
  execute $sql012$
-- 012: feature flags on the one-row settings table, shared by the web and the future mobile app.
-- NOT APPLIED by the task that wrote it (105). Applied after 011.
--
-- What changes and why:
--   * settings.features jsonb not null default '{}': a JSON object of flag -> boolean.
--     A missing key means off, so '{}' is "everything off".
--   * A check (public.valid_features, immutable SQL) allows only a JSON object whose keys are in the
--     fixed list below and whose values are booleans. Unknown keys, nulls, strings, numbers are refused.
--   * The owner may update features (column grant). 006's owner_update policy on settings already
--     covers every column, so no new policy. 006's settings_touch trigger keeps updated_at current.
--   * No new table. Nothing granted to anon. ingest() is not changed.
-- Manual steps: none.
--
-- Flags (key: meaning):
--   checkin        Daily check-in: a short evening prompt to confirm today's spending.
--   worth_it       Worth it?: mark a purchase as worth it or not, and see the totals.
--   letter         Monthly letter: a short written summary of the month, shown on the 1st.
--   sub_watch      Subscription watch: flags price rises and subscriptions that look stopped.
--   cash_check     Cash check: compares cash you logged with cash you withdrew.
--   fees           Bank fees: shows fees and charges apart from your spending.
--   usd_view       US dollar view: show totals in US dollars using the saved monthly rates.
--   trip_tags      Trip tags: groups travel spending under a trip tag with its own total.
--   heatmap        Spending heatmap: a calendar that shades busy spending days.
--   left_today     Left today: how much you can still spend today within budget.
--   cash_shortcut  Cash shortcut: a quick "Add cash expense" button on every screen.
-- Adding a flag later = a new migration that replaces public.valid_features (create or replace)
-- with the longer list. Removing a flag needs the stored key cleared first, or the check fails.

create function public.valid_features(f jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(f) = 'object'
     and not exists (
       select 1 from jsonb_each(f) e
       where e.key not in ('checkin','worth_it','letter','sub_watch','cash_check','fees',
                           'usd_view','trip_tags','heatmap','left_today','cash_shortcut')
          or jsonb_typeof(e.value) <> 'boolean')
$$;
-- Pure check, no data access; authenticated keeps execute because the check runs as the updater.
revoke all on function public.valid_features(jsonb) from public, anon;
grant execute on function public.valid_features(jsonb) to authenticated;

alter table settings
  add column features jsonb not null default '{}'::jsonb
  constraint settings_features_check check (public.valid_features(features));

grant update (features) on settings to authenticated;

-- Self-check (run by hand after applying; all must return true):
--   select public.valid_features('{}'), public.valid_features('{"fees":true,"heatmap":false}'),
--          not public.valid_features('{"nope":true}'), not public.valid_features('{"fees":"yes"}'),
--          not public.valid_features('{"fees":null}'), not public.valid_features('[]');
$sql012$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 012:embedded', true);
end $mig$;
do $mig$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'worth_it') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 013:live', true); return; end if;
  execute $sql013$
-- 013: the "worth it?" rating on transactions, weekly check-ins, and a monthly regret view.
-- NOT APPLIED by the task that wrote it (114). Applied after 011 and 012.
--
-- What changes and why:
--   * transactions.worth_it boolean, null default (null = not rated, true = worth it, false = regret).
--     The owner may update it (column grant); 003's owner_update policy already covers every column.
--   * transactions_guard is 011's body with one change: the read-only branch now applies to every
--     non-manual row (old.source <> 'manual' instead of = 'sms'), so a later source such as bank
--     statements is read-only by default. Today source is only 'sms' or 'manual', so behaviour is
--     identical. worth_it is not in the frozen column list, so SMS rows stay read-only except
--     category, note, rate and worth_it. The trigger itself is kept (only the function is replaced).
--   * checkins: one row per check-in week. week_start is a Cairo-local date and must be a Saturday
--     (the week runs Saturday to Friday, Cairo). done_at null = started, not finished. reviewed and
--     changed are counts (>= 0, changed <= reviewed). The owner may select, insert and update; no
--     delete. An insert cannot be for a future week (Cairo).
--   * v_transactions: same columns, same order, plus worth_it at the end. Postgres expanded t.* when
--     the view was created, so t.* would put worth_it in the middle and create or replace would fail;
--     the transaction columns are therefore listed by name. Dependent views (v_spending,
--     v_monthly_summary, v_monthly_totals, v_month_rates) keep their columns and are not recreated.
--   * v_monthly_regret (security_invoker): per Cairo month and category, the EGP sum and count of
--     charge and cash_expense rows rated worth_it = false. A foreign row still waiting for a rate
--     counts in tx_count but adds nothing to regret_egp.
--   * Nothing granted to anon. ingest() is not changed.
-- Manual steps: none.

-- ---------- transactions.worth_it ----------
alter table public.transactions add column worth_it boolean;
grant update (worth_it) on public.transactions to authenticated;

-- ---------- guard: 011's body; read-only branch for every non-manual row ----------
create or replace function public.transactions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.source <> 'manual' then
    if (new.occurred_at, new.bank, new.account_id, new.kind, new.currency, new.amount,
        new.merchant_id, new.source, new.description)
       is distinct from
       (old.occurred_at, old.bank, old.account_id, old.kind, old.currency, old.amount,
        old.merchant_id, old.source, old.description) then
      raise exception 'bank transactions are read-only except category, note, rate and worth it';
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

-- ---------- checkins ----------
create table public.checkins (
  week_start date primary key check (extract(isodow from week_start) = 6),  -- Saturday, Cairo date
  done_at    timestamptz,
  reviewed   int not null default 0 check (reviewed >= 0),
  changed    int not null default 0 check (changed >= 0),
  check (changed <= reviewed)
);
alter table public.checkins enable row level security;

revoke all on public.checkins from anon, authenticated;
grant select on public.checkins to authenticated;
grant insert (week_start, done_at, reviewed, changed) on public.checkins to authenticated;
grant update (done_at, reviewed, changed) on public.checkins to authenticated;

create policy owner_select on public.checkins for select to authenticated
  using ((select public.is_owner()));
create policy owner_insert on public.checkins for insert to authenticated
  with check ((select public.is_owner())
              and week_start <= (now() at time zone 'Africa/Cairo')::date);
create policy owner_update on public.checkins for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- ---------- v_transactions: 005's body, worth_it appended ----------
create or replace view public.v_transactions with (security_invoker = true) as
select t.id, t.occurred_at, t.bank, t.account_id, t.kind, t.currency, t.amount, t.merchant_id,
       t.category_override, t.note, t.source, t.description, t.fx_rate, t.fx_source, t.amount_egp,
       t.sms_id,
       c.category_id,
       to_char(t.occurred_at at time zone 'Africa/Cairo', 'YYYY-MM') as month,
       -- EGP. ATM and the rest are 0; a pending foreign row gives null.
       case when t.kind in ('charge','cash_expense') then t.amount_egp
            when t.kind = 'refund' then -t.amount_egp else 0 end as spend_amount,
       (t.currency <> 'EGP' and t.amount_egp is null and t.kind <> 'declined') as rate_pending,  -- spending and flow rows
       coalesce(g.tag_ids, '{}')           as tag_ids,            -- hand-added plus inherited
       coalesce(g.inherited_tag_ids, '{}') as inherited_tag_ids,  -- from the category, minus hand-added
       t.worth_it                                                 -- 013: null = not rated
from public.transactions t
left join public.merchants m on m.id = t.merchant_id
cross join lateral (
  select coalesce(t.category_override,
                  case t.kind when 'atm' then 'cash' when 'xfer_out' then 'transfer_out'
                              when 'xfer_in' then 'transfer_in' when 'salary' then 'salary'
                              when 'card_payment' then 'card_repayment' end,
                  m.category_id, 'uncategorised') as category_id) c
cross join lateral (
  select array_agg(distinct x.tag_id order by x.tag_id) as tag_ids,
         array_agg(distinct x.tag_id order by x.tag_id) filter (where not x.hand) as inherited_tag_ids
  from (
    select tt.tag_id, true as hand from public.transaction_tags tt where tt.transaction_id = t.id
    union all
    select ct.tag_id, false from public.category_tags ct
    where ct.category_id = c.category_id
      and (ct.since is null or (t.occurred_at at time zone 'Africa/Cairo')::date >= ct.since)
      and (ct.until is null or (t.occurred_at at time zone 'Africa/Cairo')::date <  ct.until)
      and not exists (select 1 from public.transaction_tags h where h.transaction_id = t.id and h.tag_id = ct.tag_id)
  ) x) g;
grant select on public.v_transactions to authenticated;

-- ---------- v_monthly_regret ----------
create view public.v_monthly_regret with (security_invoker = true) as
select v.month, v.category_id,
       coalesce(sum(v.amount_egp), 0) as regret_egp,
       count(*)                       as tx_count
from public.v_transactions v
where v.worth_it = false and v.kind in ('charge','cash_expense')
group by v.month, v.category_id;
grant select on public.v_monthly_regret to authenticated;

-- Self-check (run by hand after applying; all must return true):
--   select extract(isodow from date '2026-01-03') = 6;                     -- a made-up Saturday
--   select not exists (select 1 from information_schema.role_table_grants
--                      where grantee = 'anon' and table_name in ('checkins','v_monthly_regret'));
--   select (select attname from pg_attribute where attrelid = 'public.v_transactions'::regclass
--           and attnum > 0 order by attnum desc limit 1) = 'worth_it';
$sql013$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 013:embedded', true);
end $mig$;
do $mig$ begin
  if to_regclass('public.monthly_letters') is not null then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 014:live', true); return; end if;
  execute $sql014$
-- 014: stored monthly letters (the "letter" feature flag from 012).
-- NOT APPLIED by the task that wrote it (115). Applied after 013.
--
-- What changes and why:
--   * New table monthly_letters: one short plain-text summary per month and language.
--     The MCP server writes it (signed in as the owner); the web and future app read it.
--   * month is the first day of the month; lang is 'en' or 'ar'; body is 1..4000 characters.
--     Plain text only: the web renders body with textContent, never as HTML.
--   * RLS on, owner-only select/insert/update/delete via (select public.is_owner()).
--   * Column grants: select all; insert (month, lang, body); update (body) only, so a letter
--     cannot move to another month or language and created_at stays the first write time.
--   * Nothing granted to anon. ingest() is not changed.
-- Manual steps: none.

create table monthly_letters (
  month date not null check (month = date_trunc('month', month)::date),
  lang text not null check (lang in ('en','ar')),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  primary key (month, lang)
);

alter table monthly_letters enable row level security;

revoke all on monthly_letters from anon, authenticated;  -- 003 default privileges already do this; explicit for clarity
grant select, delete on monthly_letters to authenticated;
grant insert (month, lang, body) on monthly_letters to authenticated;
grant update (body) on monthly_letters to authenticated;

create policy owner_select on monthly_letters for select to authenticated
  using ((select public.is_owner()));
create policy owner_insert on monthly_letters for insert to authenticated
  with check ((select public.is_owner()));
create policy owner_update on monthly_letters for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_delete on monthly_letters for delete to authenticated
  using ((select public.is_owner()));

-- Self-check (run by hand after applying, as the owner; made-up text):
--   insert into monthly_letters (month, lang, body) values ('2026-10-01', 'en', 'Sample letter.');
--   insert into monthly_letters (month, lang, body) values ('2026-10-15', 'en', 'x');  -- must fail (month)
--   insert into monthly_letters (month, lang, body) values ('2026-10-01', 'fr', 'x');  -- must fail (lang)
--   insert into monthly_letters (month, lang, body) values ('2026-11-01', 'en', '');   -- must fail (body)
--   delete from monthly_letters where month = '2026-10-01';
$sql014$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 014:embedded', true);
end $mig$;
do $mig$ begin
  if to_regclass('public.tag_ranges') is not null then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 015:live', true); return; end if;
  execute $sql015$
-- 015: date-range tags. A tag can cover one or more Cairo date ranges (a made-up example:
-- "Trip" from 2026-03-05 to 2026-03-10), and every transaction dated in a range shows that tag.
-- NOT APPLIED by the task that wrote it (116). Applied after 011, 012, 013 and 014.
--
-- What changes and why:
--   * tag_ranges(id, tag_id, since, until): since and until are Cairo dates, both inclusive
--     (unlike category_tags.until, which is exclusive). A tag may have several ranges; ranges may
--     overlap, the view removes duplicates. Deleting a tag deletes its ranges (on delete cascade).
--     The owner may select, insert, update (since, until) and delete. An insert needs an enabled tag,
--     as for transaction_tags and category_tags. Nothing is copied onto transactions.
--   * v_transactions: 013's body (same columns, same order, worth_it last). The tag union gains a
--     third branch: tag_ranges where the Cairo date of occurred_at is in [since, until]. Range tags
--     are not hand-added, so they count as inherited (inherited_tag_ids = tag_ids minus hand-added).
--     array_agg(distinct ...) removes duplicates across the three sources. Columns are unchanged, so
--     dependent views (v_spending, v_monthly_summary, v_monthly_totals, v_month_rates,
--     v_monthly_regret) keep their frozen column lists and are not recreated.
--   * Nothing granted to anon. ingest() is not changed.
-- Manual steps: none.
--
-- Cost (explain-level): the range branch is one lookup per transaction row in the lateral join.
-- The index on tag_ranges (since, until) lets Postgres scan only ranges with since <= the row's date
-- and filter until on the index; with a handful of ranges a seq scan is just as cheap and the
-- planner may pick it. No change to the category or hand-added branches.

-- ---------- tag_ranges ----------
create table public.tag_ranges (
  id     uuid primary key default gen_random_uuid(),
  tag_id text not null references public.tags(id) on delete cascade,
  since  date not null,
  until  date not null,  -- inclusive
  check (since <= until)
);
create index on public.tag_ranges (since, until);
create index on public.tag_ranges (tag_id);  -- the FK cascade and the per-tag list in Settings
alter table public.tag_ranges enable row level security;

revoke all on public.tag_ranges from anon, authenticated;
grant select, delete on public.tag_ranges to authenticated;
grant insert (tag_id, since, until) on public.tag_ranges to authenticated;
grant update (since, until) on public.tag_ranges to authenticated;

create policy owner_select on public.tag_ranges for select to authenticated
  using ((select public.is_owner()));
create policy owner_insert on public.tag_ranges for insert to authenticated
  with check ((select public.is_owner())
              and exists (select 1 from public.tags g where g.id = tag_id and not g.disabled));
create policy owner_update on public.tag_ranges for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_delete on public.tag_ranges for delete to authenticated
  using ((select public.is_owner()));

-- ---------- v_transactions: 013's body, plus tags from tag_ranges ----------
create or replace view public.v_transactions with (security_invoker = true) as
select t.id, t.occurred_at, t.bank, t.account_id, t.kind, t.currency, t.amount, t.merchant_id,
       t.category_override, t.note, t.source, t.description, t.fx_rate, t.fx_source, t.amount_egp,
       t.sms_id,
       c.category_id,
       to_char(t.occurred_at at time zone 'Africa/Cairo', 'YYYY-MM') as month,
       -- EGP. ATM and the rest are 0; a pending foreign row gives null.
       case when t.kind in ('charge','cash_expense') then t.amount_egp
            when t.kind = 'refund' then -t.amount_egp else 0 end as spend_amount,
       (t.currency <> 'EGP' and t.amount_egp is null and t.kind <> 'declined') as rate_pending,  -- spending and flow rows
       coalesce(g.tag_ids, '{}')           as tag_ids,            -- hand-added, category and range
       coalesce(g.inherited_tag_ids, '{}') as inherited_tag_ids,  -- category and range, minus hand-added
       t.worth_it                                                 -- 013: null = not rated
from public.transactions t
left join public.merchants m on m.id = t.merchant_id
cross join lateral (
  select coalesce(t.category_override,
                  case t.kind when 'atm' then 'cash' when 'xfer_out' then 'transfer_out'
                              when 'xfer_in' then 'transfer_in' when 'salary' then 'salary'
                              when 'card_payment' then 'card_repayment' end,
                  m.category_id, 'uncategorised') as category_id) c
cross join lateral (
  select array_agg(distinct x.tag_id order by x.tag_id) as tag_ids,
         array_agg(distinct x.tag_id order by x.tag_id) filter (where not x.hand) as inherited_tag_ids
  from (
    select tt.tag_id, true as hand from public.transaction_tags tt where tt.transaction_id = t.id
    union all
    select ct.tag_id, false from public.category_tags ct
    where ct.category_id = c.category_id
      and (ct.since is null or (t.occurred_at at time zone 'Africa/Cairo')::date >= ct.since)
      and (ct.until is null or (t.occurred_at at time zone 'Africa/Cairo')::date <  ct.until)
      and not exists (select 1 from public.transaction_tags h where h.transaction_id = t.id and h.tag_id = ct.tag_id)
    union all
    select r.tag_id, false from public.tag_ranges r
    where (t.occurred_at at time zone 'Africa/Cairo')::date between r.since and r.until  -- 015, inclusive
      and not exists (select 1 from public.transaction_tags h where h.transaction_id = t.id and h.tag_id = r.tag_id)
  ) x) g;
grant select on public.v_transactions to authenticated;

-- Self-check (run by hand after applying; all must return true):
--   select not exists (select 1 from information_schema.role_table_grants
--                      where grantee = 'anon' and table_name = 'tag_ranges');
--   select relrowsecurity from pg_class where oid = 'public.tag_ranges'::regclass;
--   select (select attname from pg_attribute where attrelid = 'public.v_transactions'::regclass
--           and attnum > 0 order by attnum desc limit 1) = 'worth_it';
--   select date '2026-03-10' between date '2026-03-05' and date '2026-03-10';  -- made-up range, until inclusive
$sql015$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 015:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
delete from category_tags;  -- real inherited tags would leak into the 2000-dated fixtures; rolled back
insert into categories (id, name, type) values ('uncategorised', 'Uncategorised', 'expense'), ('zz_test_a', 'ZZTEST Category A', 'expense'),
  ('zz_test_b', 'ZZTEST Category B', 'expense'), ('zz_test_c', 'ZZTEST Category C', 'expense') on conflict (id) do nothing;
update categories set name_ar = 'ZZTEST فئة', color = 1 where id like 'zz_test_%';
insert into tags (id, name, name_ar, color, disabled) values ('zztest-tag-r', 'ZZTEST Tag R', 'ZZTEST وسم R', 1, false),
  ('zztest-tag-s', 'ZZTEST Tag S', 'ZZTEST وسم S', 2, false), ('zztest-tag-c', 'ZZTEST Tag C', 'ZZTEST وسم C', 3, false),
  ('zztest-tag-d', 'ZZTEST Tag D', 'ZZTEST وسم D', 4, true);
insert into accounts (id, bank, type) values ('ZZTEST:0001', 'CIB', 'credit card') on conflict (id) do nothing;
-- SMS rows: w1 counts as regret, ws1 is the update target
insert into raw_sms (id, received_at, sender, body, parsed) select id, '2000-04-12 10:00+00', 'ZZTEST', 'Fake SMS ' || id, true from unnest(array['zztest-w1', 'zztest-ws1']) id;
insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, category_override, worth_it) values
  ('zztest-w1', '2000-04-12 10:00+00', 'CIB', 'ZZTEST:0001', 'charge', 'EGP', 100, 'zz_test_a', false),
  ('zztest-ws1', '2000-04-14 10:00+00', 'CIB', 'ZZTEST:0001', 'charge', 'EGP', 10, 'zz_test_a', null);
-- manual rows (bank set by the trigger): w* = regret month 2000-04, r-* = tag-range edges (Cairo = UTC+2 in January 2000)
insert into transactions (id, source, kind, currency, occurred_at, amount, description, category_override, account_id, worth_it)
  select id, 'manual', kind, cur, ts::timestamptz, amt, 'ZZTEST', cat, acct, w from (values
    ('zztest-w2', 'charge', 'EGP', '2000-04-12 10:00+00', 50, 'zz_test_a', 'ZZTEST:0001', false),
    ('zztest-w3', 'cash_expense', 'EGP', '2000-04-12 10:00+00', 30, 'zz_test_a', null, false),
    ('zztest-w4', 'charge', 'EGP', '2000-04-12 10:00+00', 70, 'zz_test_a', 'ZZTEST:0001', true),
    ('zztest-w5', 'charge', 'EGP', '2000-04-12 10:00+00', 90, 'zz_test_a', 'ZZTEST:0001', null),
    ('zztest-w6', 'charge', 'USD', '2000-04-12 10:00+00', 4, 'zz_test_a', 'ZZTEST:0001', false),
    ('zztest-w7', 'refund', 'EGP', '2000-04-12 10:00+00', 20, 'zz_test_a', 'ZZTEST:0001', false),
    ('zztest-w8', 'charge', 'EGP', '2000-04-12 10:00+00', 10, 'zz_test_b', 'ZZTEST:0001', false),
    ('zztest-w9', 'charge', 'EGP', '2000-04-12 10:00+00', 15, 'zz_test_c', 'ZZTEST:0001', true),
    ('zztest-r-before', 'atm', 'EGP', '2000-01-09 21:30+00', 5, null, 'ZZTEST:0001', null),
    ('zztest-r-start', 'atm', 'EGP', '2000-01-09 22:00+00', 5, null, 'ZZTEST:0001', null),
    ('zztest-r-mid', 'atm', 'EGP', '2000-01-11 10:00+00', 5, null, 'ZZTEST:0001', null),
    ('zztest-r-end', 'atm', 'EGP', '2000-01-12 21:59:59+00', 5, null, 'ZZTEST:0001', null),
    ('zztest-r-after', 'atm', 'EGP', '2000-01-12 22:00+00', 5, null, 'ZZTEST:0001', null),
    ('zztest-r-direct', 'atm', 'EGP', '2000-01-10 10:00+00', 5, null, 'ZZTEST:0001', null)
  ) v(id, kind, cur, ts, amt, cat, acct, w);
insert into transaction_tags (transaction_id, tag_id) values ('zztest-r-direct', 'zztest-tag-r');
insert into tag_ranges (tag_id, since, until) values ('zztest-tag-r', '2000-01-10', '2000-01-12'), ('zztest-tag-r', '2000-01-11', '2000-01-11'),
  ('zztest-tag-s', '2000-01-11', '2000-01-11'), ('zztest-tag-c', '2000-03-01', '2000-03-02');
create temp table rls_results (n serial, check_name text, result text, detail text);
create function pg_temp.chk(p_name text, p_role text, p_uid text, p_sql text, p_expect text) returns void language plpgsql as $f$
declare v_n numeric; v_state text; v_msg text; v_pass boolean;  -- p_expect: positive | zero | denied (42501) | raises (P0001) | state:NNNNN
begin
  if p_role is not null then
    perform set_config('request.jwt.claims', case when p_uid is null then json_build_object('role', p_role)::text else json_build_object('sub', p_uid, 'role', p_role)::text end, true);
    perform set_config('request.jwt.claim.sub', coalesce(p_uid, ''), true); perform set_config('role', p_role, true);
  end if;
  begin execute p_sql into v_n; exception when others then v_state := sqlstate; v_msg := sqlerrm; end;
  perform set_config('role', 'none', true); perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  v_pass := case p_expect when 'positive' then v_state is null and v_n > 0 when 'zero' then v_state is null and v_n = 0
    when 'denied' then v_state = '42501' when 'raises' then v_state = 'P0001' else v_state = substr(p_expect, 7) end;
  insert into rls_results (check_name, result, detail) values (p_name, case when v_pass then 'PASS' else 'FAIL' end, 'expect ' || p_expect || case when v_pass then '' else format('; got %s %s', coalesce(v_state, v_n::text), v_msg) end);
end $f$;
-- o = owner, x = non-owner authenticated, a = anon, s = session role (postgres); cnt = run a DML and count its rows
create function pg_temp.o(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, 'authenticated', '00000000-0000-4000-8000-00000000a001', q, e) $f$;
create function pg_temp.x(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, 'authenticated', '00000000-0000-4000-8000-00000000b002', q, e) $f$;
create function pg_temp.a(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, 'anon', null, q, e) $f$;
create function pg_temp.s(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, null, null, q, e) $f$;
create function pg_temp.cnt(q text) returns text language sql as $f$ select 'with r as (' || q || ' returning 1) select count(*) from r' $f$;
do $$
declare
  c text; col text; v text;
  rg constant text := $q$select (regret_egp = %s and tx_count = %s)::int from v_monthly_regret where month = '2000-04' and category_id = %L$q$;
  tg constant text := $q$select (tag_ids::text = %L and inherited_tag_ids::text = %L)::int from v_transactions where id = %L$q$;
begin
  -- ===== 013: worth_it =====
  perform pg_temp.s('013 v_transactions ends with worth_it', $q$select (attname = 'worth_it')::int from pg_attribute where attrelid = 'public.v_transactions'::regclass and attnum > 0 order by attnum desc limit 1$q$, 'positive');
  perform pg_temp.s('013 worth_it defaults to null', $q$select count(*) from transactions where id = 'zztest-ws1' and worth_it is null$q$, 'positive');
  perform pg_temp.o('013 owner reads dependent view v_spending', 'select count(*) + 1 from v_spending', 'positive');
  perform pg_temp.o('013 owner sets worth_it true on an SMS row', pg_temp.cnt($q$update transactions set worth_it = true where id = 'zztest-ws1'$q$), 'positive');
  perform pg_temp.o('013 owner sets worth_it back to null', pg_temp.cnt($q$update transactions set worth_it = null where id = 'zztest-ws1'$q$), 'positive');
  perform pg_temp.o('013 owner sets worth_it false on a manual row', pg_temp.cnt($q$update transactions set worth_it = false where id = 'zztest-w4'$q$), 'positive');
  perform pg_temp.o('013 owner sets worth_it back to true (manual)', pg_temp.cnt($q$update transactions set worth_it = true where id = 'zztest-w4'$q$), 'positive');
  perform pg_temp.o('013 SMS category and note still editable', pg_temp.cnt($q$update transactions set category_override = 'zz_test_b', note = 'ZZTEST' where id = 'zztest-ws1'$q$), 'positive');
  foreach c in array array['amount = 11', 'occurred_at = now() - interval ''1 day''', 'kind = ''refund''', 'currency = ''USD''', 'merchant_id = ''ZZTEST NOPE''', 'account_id = null', 'description = ''ZZTEST x''', 'amount = 11, worth_it = true'] loop
    perform pg_temp.o('013 SMS row frozen: ' || c, pg_temp.cnt('update transactions set ' || c || ' where id = ''zztest-ws1'''), 'raises');
  end loop;
  foreach col in array array['source = ''manual''', 'bank = ''HSBC''', 'id = ''zztest-zz'''] loop
    perform pg_temp.o('013 no grant: ' || col, pg_temp.cnt('update transactions set ' || col || ' where id = ''zztest-ws1'''), 'denied');
  end loop;
  perform pg_temp.a('013 anon cannot update worth_it', pg_temp.cnt($q$update transactions set worth_it = true$q$), 'denied');
  perform pg_temp.x('013 non-owner worth_it update changes 0 rows', pg_temp.cnt($q$update transactions set worth_it = true where id = 'zztest-ws1'$q$), 'zero');
  perform pg_temp.s('013 non-owner update left worth_it alone', $q$select count(*) from transactions where id = 'zztest-ws1' and worth_it is null$q$, 'positive');
  -- v_monthly_regret: false only, charge + cash_expense only, pending foreign row counted but adds no EGP
  perform pg_temp.o('013 regret A = 100+50+30 EGP, 4 rows (w1 w2 w3 w6)', format(rg, 180, 4, 'zz_test_a'), 'positive');
  perform pg_temp.o('013 regret B = 10 EGP, 1 row', format(rg, 10, 1, 'zz_test_b'), 'positive');
  perform pg_temp.o('013 regret C (only worth it true) has no row', $q$select count(*) from v_monthly_regret where category_id = 'zz_test_c'$q$, 'zero');
  perform pg_temp.o('013 owner marks w5 as regret', pg_temp.cnt($q$update transactions set worth_it = false where id = 'zztest-w5'$q$), 'positive');
  perform pg_temp.o('013 regret A now 270 EGP, 5 rows', format(rg, 270, 5, 'zz_test_a'), 'positive');
  perform pg_temp.x('013 non-owner sees no regret rows', 'select count(*) from v_monthly_regret', 'zero');
  perform pg_temp.a('013 anon cannot read v_monthly_regret', 'select count(*) from v_monthly_regret', 'denied');
  -- checkins
  perform pg_temp.o('013 owner inserts a Saturday week', pg_temp.cnt($q$insert into checkins (week_start, done_at, reviewed, changed) values ('2000-01-01', now(), 5, 2)$q$), 'positive');
  perform pg_temp.o('013 owner inserts with defaults', pg_temp.cnt($q$insert into checkins (week_start) values ('2000-01-08')$q$), 'positive');
  perform pg_temp.o('013 defaults are 0 and 0, done_at null', $q$select count(*) from checkins where week_start = '2000-01-08' and reviewed = 0 and changed = 0 and done_at is null$q$, 'positive');
  perform pg_temp.o('013 owner reads checkins', 'select count(*) from checkins', 'positive');
  perform pg_temp.o('013 a Sunday is refused', pg_temp.cnt($q$insert into checkins (week_start) values ('2000-01-02')$q$), 'state:23514');
  perform pg_temp.o('013 a Friday is refused', pg_temp.cnt($q$insert into checkins (week_start) values ('2000-01-07')$q$), 'state:23514');
  perform pg_temp.o('013 changed > reviewed refused', pg_temp.cnt($q$insert into checkins (week_start, reviewed, changed) values ('2000-01-15', 1, 2)$q$), 'state:23514');
  perform pg_temp.o('013 negative reviewed refused', pg_temp.cnt($q$insert into checkins (week_start, reviewed) values ('2000-01-15', -1)$q$), 'state:23514');
  perform pg_temp.o('013 negative changed refused', pg_temp.cnt($q$insert into checkins (week_start, changed) values ('2000-01-15', -1)$q$), 'state:23514');
  perform pg_temp.o('013 duplicate week refused', pg_temp.cnt($q$insert into checkins (week_start) values ('2000-01-01')$q$), 'state:23505');
  perform pg_temp.o('013 null week refused (RLS check runs before not-null)', pg_temp.cnt($q$insert into checkins (week_start) values (null)$q$), 'denied');
  perform pg_temp.o('013 future Saturday refused (RLS)', pg_temp.cnt($q$insert into checkins (week_start) values ('2099-01-03')$q$), 'denied');
  perform pg_temp.o('013 owner updates done_at, reviewed, changed', pg_temp.cnt($q$update checkins set done_at = now(), reviewed = 7, changed = 3 where week_start = '2000-01-08'$q$), 'positive');
  perform pg_temp.o('013 update changed > reviewed refused', pg_temp.cnt($q$update checkins set changed = 9 where week_start = '2000-01-08'$q$), 'state:23514');
  perform pg_temp.o('013 owner cannot move week_start (no grant)', pg_temp.cnt($q$update checkins set week_start = '2000-01-15' where week_start = '2000-01-08'$q$), 'denied');
  perform pg_temp.o('013 owner cannot delete checkins (no grant)', pg_temp.cnt($q$delete from checkins$q$), 'denied');
  perform pg_temp.x('013 non-owner sees no checkins', 'select count(*) from checkins', 'zero');
  perform pg_temp.x('013 non-owner cannot insert checkin', pg_temp.cnt($q$insert into checkins (week_start) values ('2000-01-15')$q$), 'denied');
  perform pg_temp.x('013 non-owner update changes 0 rows', pg_temp.cnt($q$update checkins set reviewed = 9$q$), 'zero');
  perform pg_temp.a('013 anon cannot read checkins', 'select count(*) from checkins', 'denied');
  perform pg_temp.a('013 anon cannot insert checkin', pg_temp.cnt($q$insert into checkins (week_start) values ('2000-01-15')$q$), 'denied');
  perform pg_temp.s('013 checkins has RLS on, no grants to anon', $q$select (c.relrowsecurity and not exists (select 1 from information_schema.role_table_grants g where g.grantee = 'anon' and g.table_name in ('checkins', 'v_monthly_regret', 'monthly_letters', 'tag_ranges')))::int from pg_class c where c.oid = 'public.checkins'::regclass$q$, 'positive');

  -- ===== 014: monthly_letters =====
  perform pg_temp.o('014 owner inserts en letter', pg_temp.cnt($q$insert into monthly_letters (month, lang, body) values ('2000-04-01', 'en', 'ZZTEST letter')$q$), 'positive');
  perform pg_temp.o('014 owner inserts ar letter, same month', pg_temp.cnt($q$insert into monthly_letters (month, lang, body) values ('2000-04-01', 'ar', 'ZZTEST رسالة')$q$), 'positive');
  perform pg_temp.o('014 body of 1 char ok', pg_temp.cnt($q$insert into monthly_letters (month, lang, body) values ('2000-05-01', 'en', 'x')$q$), 'positive');
  perform pg_temp.o('014 body of 4000 chars ok', pg_temp.cnt(format($q$insert into monthly_letters (month, lang, body) values ('2000-06-01', 'en', %L)$q$, repeat('x', 4000))), 'positive');
  perform pg_temp.o('014 body of 4001 chars refused', pg_temp.cnt(format($q$insert into monthly_letters (month, lang, body) values ('2000-07-01', 'en', %L)$q$, repeat('x', 4001))), 'state:23514');
  perform pg_temp.o('014 empty body refused', pg_temp.cnt($q$insert into monthly_letters (month, lang, body) values ('2000-07-01', 'en', '')$q$), 'state:23514');
  perform pg_temp.o('014 null body refused', pg_temp.cnt($q$insert into monthly_letters (month, lang, body) values ('2000-07-01', 'en', null)$q$), 'state:23502');
  perform pg_temp.o('014 month not the 1st refused', pg_temp.cnt($q$insert into monthly_letters (month, lang, body) values ('2000-07-15', 'en', 'x')$q$), 'state:23514');
  perform pg_temp.o('014 lang fr refused', pg_temp.cnt($q$insert into monthly_letters (month, lang, body) values ('2000-07-01', 'fr', 'x')$q$), 'state:23514');
  perform pg_temp.o('014 duplicate month+lang refused', pg_temp.cnt($q$insert into monthly_letters (month, lang, body) values ('2000-04-01', 'en', 'again')$q$), 'state:23505');
  perform pg_temp.o('014 owner reads letters', 'select count(*) from monthly_letters', 'positive');
  perform pg_temp.o('014 owner updates body', pg_temp.cnt($q$update monthly_letters set body = 'ZZTEST edited' where month = '2000-04-01' and lang = 'en'$q$), 'positive');
  perform pg_temp.o('014 update to empty body refused', pg_temp.cnt($q$update monthly_letters set body = '' where month = '2000-04-01' and lang = 'en'$q$), 'state:23514');
  perform pg_temp.o('014 update to 4001 chars refused', pg_temp.cnt(format($q$update monthly_letters set body = %L where month = '2000-04-01' and lang = 'en'$q$, repeat('x', 4001))), 'state:23514');
  foreach col in array array['month = ''2000-08-01''', 'lang = ''ar''', 'created_at = now()'] loop
    perform pg_temp.o('014 no update grant: ' || col, pg_temp.cnt('update monthly_letters set ' || col || ' where month = ''2000-05-01'''), 'denied');
  end loop;
  perform pg_temp.o('014 owner cannot set created_at on insert', pg_temp.cnt($q$insert into monthly_letters (month, lang, body, created_at) values ('2000-07-01', 'en', 'x', now())$q$), 'denied');
  perform pg_temp.x('014 non-owner sees no letters', 'select count(*) from monthly_letters', 'zero');
  perform pg_temp.x('014 non-owner cannot insert letter', pg_temp.cnt($q$insert into monthly_letters (month, lang, body) values ('2000-07-01', 'en', 'x')$q$), 'denied');
  perform pg_temp.x('014 non-owner update changes 0 rows', pg_temp.cnt($q$update monthly_letters set body = 'hacked'$q$), 'zero');
  perform pg_temp.x('014 non-owner delete changes 0 rows', pg_temp.cnt($q$delete from monthly_letters$q$), 'zero');
  perform pg_temp.a('014 anon cannot read letters', 'select count(*) from monthly_letters', 'denied');
  perform pg_temp.a('014 anon cannot insert letter', pg_temp.cnt($q$insert into monthly_letters (month, lang, body) values ('2000-07-01', 'en', 'x')$q$), 'denied');
  perform pg_temp.a('014 anon cannot delete letters', pg_temp.cnt($q$delete from monthly_letters$q$), 'denied');
  perform pg_temp.o('014 owner deletes a letter', pg_temp.cnt($q$delete from monthly_letters where month = '2000-05-01'$q$), 'positive');
  perform pg_temp.s('014 deleted letter is gone, others stay', $q$select (count(*) filter (where month = '2000-05-01') = 0 and count(*) filter (where month = '2000-04-01') = 2)::int from monthly_letters$q$, 'positive');

  -- ===== 015: tag_ranges =====
  perform pg_temp.o('015 before range: no tag (Cairo Jan 9 23:30)', format(tg, '{}', '{}', 'zztest-r-before'), 'positive');
  perform pg_temp.o('015 range start edge in (Cairo midnight; UTC is the day before)', format(tg, '{zztest-tag-r}', '{zztest-tag-r}', 'zztest-r-start'), 'positive');
  perform pg_temp.o('015 two ranges, two tags, each tag once, sorted', format(tg, '{zztest-tag-r,zztest-tag-s}', '{zztest-tag-r,zztest-tag-s}', 'zztest-r-mid'), 'positive');
  perform pg_temp.o('015 range end edge in (until inclusive, Cairo 23:59:59)', format(tg, '{zztest-tag-r}', '{zztest-tag-r}', 'zztest-r-end'), 'positive');
  perform pg_temp.o('015 day after range: no tag (Cairo midnight)', format(tg, '{}', '{}', 'zztest-r-after'), 'positive');
  perform pg_temp.o('015 direct tag + range: one tag, not inherited', format(tg, '{zztest-tag-r}', '{}', 'zztest-r-direct'), 'positive');
  perform pg_temp.o('015 a tag may have several ranges (as written; design 125 says one)', $q$select (count(*) >= 2)::int from tag_ranges where tag_id = 'zztest-tag-r'$q$, 'positive');
  perform pg_temp.s('015 delete tag with ranges', pg_temp.cnt($q$delete from tags where id = 'zztest-tag-c'$q$), 'positive');
  perform pg_temp.s('015 its ranges cascaded away', $q$select count(*) from tag_ranges where tag_id = 'zztest-tag-c'$q$, 'zero');
  perform pg_temp.o('015 owner inserts a range', pg_temp.cnt($q$insert into tag_ranges (tag_id, since, until) values ('zztest-tag-r', '2000-02-01', '2000-02-05')$q$), 'positive');
  perform pg_temp.o('015 one-day range (since = until) ok', pg_temp.cnt($q$insert into tag_ranges (tag_id, since, until) values ('zztest-tag-r', '2000-02-10', '2000-02-10')$q$), 'positive');
  perform pg_temp.o('015 since > until refused', pg_temp.cnt($q$insert into tag_ranges (tag_id, since, until) values ('zztest-tag-r', '2000-02-06', '2000-02-05')$q$), 'state:23514');
  perform pg_temp.o('015 null since refused', pg_temp.cnt($q$insert into tag_ranges (tag_id, since, until) values ('zztest-tag-r', null, '2000-02-05')$q$), 'state:23502');
  perform pg_temp.o('015 disabled tag refused (RLS)', pg_temp.cnt($q$insert into tag_ranges (tag_id, since, until) values ('zztest-tag-d', '2000-02-01', '2000-02-05')$q$), 'denied');
  perform pg_temp.o('015 unknown tag refused (RLS)', pg_temp.cnt($q$insert into tag_ranges (tag_id, since, until) values ('zztest-nope', '2000-02-01', '2000-02-05')$q$), 'denied');
  perform pg_temp.o('015 owner cannot set id on insert', pg_temp.cnt($q$insert into tag_ranges (id, tag_id, since, until) values (gen_random_uuid(), 'zztest-tag-r', '2000-03-01', '2000-03-02')$q$), 'denied');
  perform pg_temp.o('015 owner reads ranges', 'select count(*) from tag_ranges', 'positive');
  perform pg_temp.o('015 owner updates since and until', pg_temp.cnt($q$update tag_ranges set since = '2000-02-02', until = '2000-02-06' where since = '2000-02-01'$q$), 'positive');
  perform pg_temp.o('015 update to since > until refused', pg_temp.cnt($q$update tag_ranges set since = '2000-03-01' where since = '2000-02-02'$q$), 'state:23514');
  perform pg_temp.o('015 owner cannot move a range to another tag', pg_temp.cnt($q$update tag_ranges set tag_id = 'zztest-tag-s' where since = '2000-02-02'$q$), 'denied');
  perform pg_temp.x('015 non-owner sees no ranges', 'select count(*) from tag_ranges', 'zero');
  perform pg_temp.x('015 non-owner cannot insert range', pg_temp.cnt($q$insert into tag_ranges (tag_id, since, until) values ('zztest-tag-r', '2000-03-01', '2000-03-02')$q$), 'denied');
  perform pg_temp.x('015 non-owner update changes 0 rows', pg_temp.cnt($q$update tag_ranges set until = '2000-12-31'$q$), 'zero');
  perform pg_temp.x('015 non-owner delete changes 0 rows', pg_temp.cnt($q$delete from tag_ranges$q$), 'zero');
  perform pg_temp.a('015 anon cannot read ranges', 'select count(*) from tag_ranges', 'denied');
  perform pg_temp.a('015 anon cannot insert range', pg_temp.cnt($q$insert into tag_ranges (tag_id, since, until) values ('zztest-tag-r', '2000-03-01', '2000-03-02')$q$), 'denied');
  perform pg_temp.a('015 anon cannot delete ranges', pg_temp.cnt($q$delete from tag_ranges$q$), 'denied');
  perform pg_temp.o('015 owner deletes a range', pg_temp.cnt($q$delete from tag_ranges where since = '2000-02-10'$q$), 'positive');
  perform pg_temp.s('015 tag_ranges has RLS on', $q$select relrowsecurity::int from pg_class where oid = 'public.tag_ranges'::regclass$q$, 'positive');
  perform pg_temp.s('015 v_transactions still ends with worth_it', $q$select (attname = 'worth_it')::int from pg_attribute where attrelid = 'public.v_transactions'::regclass and attnum > 0 order by attnum desc limit 1$q$, 'positive');
  perform pg_temp.o('015 regret view still works after 015 (A = 270)', format(rg, 270, 5, 'zz_test_a'), 'positive');
end $$;
do $$
declare v_total int; v_fail int; v_report text;
begin
  select count(*), count(*) filter (where result <> 'PASS'), string_agg(format('%s %s %s', n, result, check_name)
    || case when result <> 'PASS' then ' -- ' || detail else '' end, E'\n' order by n) into v_total, v_fail, v_report from rls_results;
  raise exception E'RLS_CHECK REPORT: % of % PASS, % FAIL (transaction aborted, nothing saved)\n%\n%',
    v_total - v_fail, v_total, v_fail, current_setting('live_check.applied', true), v_report;
end $$;
rollback;
