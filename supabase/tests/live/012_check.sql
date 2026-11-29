-- Live check for 012 (feature flags), task 106. Needs 003..010 live. 011 is embedded too (012 comes after it).
-- One transaction, never commits: the last DO block RAISES the report. Send as ONE execute_sql query. 011/012 are
-- embedded verbatim, skipped when live. Fake uuids only; the real owner_uid is overwritten in the transaction only.
begin; select set_config('live_check.applied', 'migrations:', true);
do $mig$ begin
  if has_column_privilege('authenticated', 'public.transactions', 'merchant_id', 'INSERT') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 011:live', true); return; end if;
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
$sql11$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 011:embedded', true);
end $mig$;
do $mig$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'settings' and column_name = 'features') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 012:live', true); return; end if;
  execute $sql12$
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
$sql12$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 012:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value; create temp table rls_results (n serial, check_name text, result text, detail text);
create function pg_temp.chk(p_name text, p_role text, p_uid text, p_sql text, p_expect text) returns void language plpgsql as $f$
declare v_n numeric; v_state text; v_msg text; v_pass boolean;  -- p_expect: positive | zero | denied (42501) | state:NNNNN
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', p_role)::text, true);
  perform set_config('request.jwt.claim.sub', coalesce(p_uid, ''), true); perform set_config('role', p_role, true);
  begin execute p_sql into v_n; exception when others then v_state := sqlstate; v_msg := sqlerrm; end;
  perform set_config('role', 'none', true); v_pass := case p_expect when 'positive' then v_state is null and v_n > 0 when 'zero' then v_state is null and v_n = 0
    when 'denied' then v_state = '42501' else v_state = substr(p_expect, 7) end;
  insert into rls_results (check_name, result, detail) values (p_name, case when v_pass then 'PASS' else 'FAIL' end, 'expect ' || p_expect || case when v_pass then '' else format('; got %s %s', coalesce(v_state, v_n::text), v_msg) end);
end $f$;
do $$
declare
  o constant text := '00000000-0000-4000-8000-00000000a001'; x constant text := '00000000-0000-4000-8000-00000000b002'; v text;
  bad constant text[] := array['{"nope":true}', '{"fees":"yes"}', '{"fees":null}', '{"fees":1}', '{"fees":{}}',
    '{"fees":true,"nope":false}', '[]', '[true]', '"fees"', 'true', 'null', '5'];
  okf constant text[] := array['{"fees":true,"heatmap":false}', '{"fees":false}', '{}',
    '{"checkin":true,"worth_it":true,"letter":true,"sub_watch":true,"cash_check":true,"fees":true,"usd_view":true,"trip_tags":true,"heatmap":true,"left_today":true,"cash_shortcut":true}'];
  f text;
  upd constant text := 'with u as (update settings set features = %L::jsonb returning 1) select count(*) from u';
begin
  perform pg_temp.chk('012 owner reads default {}', 'authenticated', o, $q$select count(*) from settings where features = '{}'::jsonb$q$, 'positive');
  foreach v in array okf loop
    perform pg_temp.chk('012 owner sets ' || left(v, 40), 'authenticated', o, format(upd, v), 'positive');
    perform pg_temp.chk('012 owner reads back ' || left(v, 40), 'authenticated', o, format('select count(*) from settings where features = %L::jsonb', v), 'positive');
  end loop;
  foreach v in array bad loop perform pg_temp.chk('012 owner rejected ' || v, 'authenticated', o, format(upd, v), 'state:23514'); end loop;
  perform pg_temp.chk('012 owner cannot set SQL null', 'authenticated', o, 'with u as (update settings set features = null returning 1) select count(*) from u', 'state:23502');
  perform pg_temp.chk('012 anon cannot read features', 'anon', null, 'select count(*) from settings where features is not null', 'denied');
  perform pg_temp.chk('012 anon cannot update features', 'anon', null, format(upd, '{"fees":true}'), 'denied');
  perform pg_temp.chk('012 anon cannot run valid_features', 'anon', null, $q$select (public.valid_features('{}'))::int$q$, 'denied');
  perform pg_temp.chk('012 non-owner cannot read features', 'authenticated', x, 'select count(*) from settings where features is not null', 'zero');
  select features::text into f from settings limit 1; -- owner's value just before the non-owner update (superuser, no RLS)
  perform pg_temp.chk('012 non-owner update changes 0 rows', 'authenticated', x, format(upd, '{"fees":true}'), 'zero');
  perform pg_temp.chk('012 non-owner update left features alone', 'authenticated', o, format('select count(*) from settings where features = %L::jsonb', f), 'positive');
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
