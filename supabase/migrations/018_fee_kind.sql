-- 018: bank fee amount on SMS charges (task 153; decision in docs/design/fees/DESIGN.md, task 151).
-- NOT APPLIED by the task that wrote it (153). Task 156 applies it, after 016 and 017.
--
-- What changes and why:
--   * No new 'fee' kind. Banks send no fee-only SMS; the only fees seen are stated inside a charge
--     SMS (e.g. "... EGP 1,200.00 ... fees EGP 45.50", made-up). So transactions_kind_check (004),
--     transactions_manual_shape (016) and transactions_statement_shape (016) are NOT changed, and
--     manual and statement rows cannot carry a fee.
--   * New column transactions.fee_egp numeric(12,2), nullable. Check transactions_fee_egp:
--     null, or >= 0 on an SMS row only. Manual and statement rows cannot set it (no insert or update
--     grant to authenticated, and the check refuses it anyway). Nothing is granted on it: only the
--     table owner (ingest(), security definer) could write it. Read: 003's table-wide select.
--   * Spending: the fee is already inside the charged amount, so fee_egp is informational and is
--     NOT added to spend_amount, spent_egp or any other total (no double count). v_transactions,
--     v_spending and v_monthly_summary are not changed.
--   * v_monthly_totals: 004's body, same columns in the same order, plus two at the end:
--       fees_egp  = sum(fee_egp) for the month (null when none), already included in spent_egp;
--       fee_count = number of rows with a fee (0 when none).
--     Read from public.transactions (v_transactions has no fee_egp), month by Cairo time as in
--     v_transactions. Every row with a fee is also in v_transactions, so its month is always in f.
--     v_month_rates (006) depends on it and is unaffected (columns only appended).
--   * Nothing is granted to anon. The existing select grant on v_monthly_totals stays.
--
-- ingest() IS changed (manager amendment to task 153, 2026-11-29), in the transactions insert only: it
-- stores fee_egp and fills a missing one on re-ingest (follow-up fix, review 155). Otherwise the body
-- is 011's ingest exactly (008's fail-closed token, security definer,
-- set search_path = public, same revoke and grant), redefined below after the column exists.
-- Diff vs 011:
--   -  insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id)
--   +  insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id, fee_egp)
--        select x->>'tx_id', (x->>'datetime')::timestamptz, x->>'bank', x->>'account_id', x->>'kind',
--   -           x->>'currency', (x->>'amount')::numeric, nullif(x->>'merchant_id','')
--   +           x->>'currency', (x->>'amount')::numeric, nullif(x->>'merchant_id',''),
--   +           nullif(x->>'fee_egp','')::numeric
-- Fits transactions_fee_egp: ingest rows take source's default 'sms' (004); mac-sync/parse.py sets
-- fee_egp only on charge rows, from an unsigned EGP amount (>= 0), else None, sent as JSON null -> SQL
-- null. mac-sync/sync.py sends 'fee_egp' in each tx. Older sync.py versions omit it -> null.
--   -  on conflict (id) do nothing;
--   +  on conflict (id) do update set fee_egp = excluded.fee_egp
--   +    where public.transactions.fee_egp is null and excluded.fee_egp is not null
--   +      and public.transactions.source = 'sms';
-- Backfill (review 155 major): rows synced before 018 have fee_egp null. The fee parser lives only
-- in mac-sync/parse.py (no SQL copy), so a re-ingest (sync.py --full) fills them through the
-- conflict branch above. Postgres semantics of that branch:
--   * Only fee_egp is in the SET list, so every other column keeps its stored value.
--   * It writes only when the stored fee is null and a fee is sent: a stored fee (even 0) is never
--     overwritten, and a re-ingest without a fee leaves null. A non-sms row (id clash) is left alone,
--     as before; transactions_fee_egp (source = 'sms') therefore still holds on every write.
--   * When the WHERE is false the row is neither updated nor counted (same as do nothing).
--   * transactions_guard (013 live, 016 after it) allows the UPDATE: fee_egp is not in its frozen
--     tuple of a non-manual row. It runs inside ingest() as the definer (table owner), so no column
--     grant is needed and none is added; RLS is not forced on transactions.
--   * Limit: do update refuses a payload with the same tx_id twice in one call ("cannot affect row
--     a second time"); sync.py sends one tx per SMS guid, so this does not happen.
-- Return value: get diagnostics row_count counts inserted plus updated rows, so tx_added now means
-- "transactions added or fee-filled". sync.py only prints it; sms_added and merchants_added unchanged.
-- Token check, security definer, search_path, revoke and grant: byte-identical to 011.
--
-- Manual steps: after applying 018, run `python3 -I mac-sync/sync.py --full` once to fill fees on
-- existing rows.

alter table public.transactions
  add column fee_egp numeric(12,2),
  add constraint transactions_fee_egp check (fee_egp is null or (fee_egp >= 0 and source = 'sms'));

-- ---------- v_monthly_totals: 004's body, fees_egp and fee_count appended ----------
create or replace view public.v_monthly_totals with (security_invoker = true) as
with s as (
  select month,
         sum(spend_amount) spent_egp,
         sum(spend_amount) filter (where kind='charge' and currency='EGP') card_egp,
         sum(spend_amount) filter (where kind='charge' and currency<>'EGP') foreign_egp,
         count(*)          filter (where kind='charge' and currency<>'EGP') foreign_count,
         sum(spend_amount) filter (where kind='cash_expense') cash_spent_egp,
         -sum(spend_amount) filter (where kind='refund') refunds_egp,
         sum(spend_amount) filter (where category_id in ('subscriptions','dev_tools')) subscriptions_egp,
         sum(spend_amount) filter (where category_type='installment') installments_egp,
         count(*) filter (where kind <> 'refund') tx_count
  from public.v_spending group by month),
f as (
  select month,
         sum(amount_egp) filter (where kind='atm') cash_withdrawn_egp,
         sum(amount_egp) filter (where kind='xfer_out') transfers_out_egp,
         sum(amount_egp) filter (where kind='xfer_in') transfers_in_egp,
         sum(amount_egp) filter (where kind='salary') salary_egp,
         sum(amount_egp) filter (where kind='card_payment') card_repayments_egp,
         count(*)    filter (where rate_pending) foreign_pending_count
  from public.v_transactions group by month),
-- Pending amounts per currency, e.g. {"USD": 12.50, "EUR": 3.00}; never added across currencies.
p as (
  select month, jsonb_object_agg(currency, amt) foreign_pending
  from (select month, currency::text currency, sum(amount) amt from public.v_transactions
        where rate_pending group by month, currency) x
  group by month),
-- 018: fees stated in charge SMS; informational, already inside spent_egp.
e as (
  select to_char(t.occurred_at at time zone 'Africa/Cairo', 'YYYY-MM') as month,
         sum(t.fee_egp) fees_egp, count(*) fee_count
  from public.transactions t where t.fee_egp is not null group by 1)
select coalesce(s.month, f.month) as month,
       s.spent_egp, s.card_egp, s.foreign_egp, s.foreign_count, s.cash_spent_egp, s.refunds_egp,
       s.subscriptions_egp, s.installments_egp, s.tx_count,
       f.cash_withdrawn_egp, f.transfers_out_egp, f.transfers_in_egp, f.salary_egp, f.card_repayments_egp,
       f.foreign_pending_count, p.foreign_pending,
       e.fees_egp, coalesce(e.fee_count, 0) as fee_count
from s full join f on f.month = s.month
left join p on p.month = coalesce(s.month, f.month)
left join e on e.month = coalesce(s.month, f.month);

-- ---------- ingest: 011 body; transactions insert also stores fee_egp (018) ----------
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

  insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id, fee_egp)
    select x->>'tx_id', (x->>'datetime')::timestamptz, x->>'bank', x->>'account_id', x->>'kind',
           x->>'currency', (x->>'amount')::numeric, nullif(x->>'merchant_id',''),
           nullif(x->>'fee_egp','')::numeric
    from jsonb_array_elements(coalesce(p->'tx','[]')) x
  -- 018: re-ingest fills a missing fee only; nothing else on the row changes (see header).
  on conflict (id) do update set fee_egp = excluded.fee_egp
    where public.transactions.fee_egp is null and excluded.fee_egp is not null
      and public.transactions.source = 'sms';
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

-- Self-check (run by hand after applying; all must return true):
--   select (select array_agg(attname order by attnum) from pg_attribute
--           where attrelid = 'public.v_monthly_totals'::regclass and attnum > 0)
--        = array['month','spent_egp','card_egp','foreign_egp','foreign_count','cash_spent_egp',
--                'refunds_egp','subscriptions_egp','installments_egp','tx_count','cash_withdrawn_egp',
--                'transfers_out_egp','transfers_in_egp','salary_egp','card_repayments_egp',
--                'foreign_pending_count','foreign_pending','fees_egp','fee_count']::name[];
--   select not exists (select 1 from information_schema.role_column_grants
--                      where grantee in ('anon','authenticated') and table_name = 'transactions'
--                        and column_name = 'fee_egp' and privilege_type in ('INSERT','UPDATE'));
--   select (select attname from pg_attribute where attrelid = 'public.v_transactions'::regclass
--           and attnum > 0 order by attnum desc limit 1) = 'worth_it';  -- v_transactions unchanged
-- Made-up behaviour checks (task 154 writes the live tests, rolled back):
--   SMS charge EGP 1200.00 with fee_egp 45.50 in month 2026-03 -> spent_egp includes 1200.00 only
--   (not 1245.50), fees_egp 45.50, fee_count 1; a manual or statement row with fee_egp -> check fails;
--   fee_egp -1 -> check fails; a month with no fees -> fees_egp null, fee_count 0.
