-- Live check for migration 018 (fee_egp on SMS charges, v_monthly_totals fees_egp/fee_count, ingest() stores fee_egp), task 154.
-- Needs 001..015 live (guard below); 016/017 are NOT needed (018 touches none of their objects). 018 is embedded verbatim and
-- skipped when already live (fee_egp column exists); check_embed.py proves it is byte-identical to supabase/migrations.
-- One transaction, never commits: the last DO block RAISES the report. Send as ONE execute_sql query. Only made-up data:
-- ZZTEST ids, made-up tokens, month 2001-03 / 2001-04 (no real data there). owner = 00..a001, non-owner = 00..b002.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regclass('public.tag_ranges') is null or to_regclass('public.checkins') is null or to_regclass('public.monthly_letters') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'worth_it')
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'settings' and column_name = 'features') then
    raise exception 'live guard: 001-015 are not live (tag_ranges, checkins, monthly_letters, worth_it or settings.features missing); apply them first';
  end if;
end $g$;
do $mig$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'fee_egp') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 018:live', true); return; end if;
  execute $sql018$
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
$sql018$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 018:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
insert into private.config (key, value) values ('ingest_token', 'zz-sync-token-0001') on conflict (key) do update set value = excluded.value;
insert into categories (id, name, type) values ('uncategorised', 'Uncategorised', 'expense'), ('zz_test_a', 'ZZTEST Category A', 'expense') on conflict (id) do nothing;
insert into accounts (id, bank, type) values ('ZZTEST:0001', 'CIB', 'credit card');
insert into raw_sms (id, received_at, sender, body, parsed) values ('zztest-h2', now(), 'ZZTEST', 'ZZTEST made-up', true);  -- FK target for the direct sms insert below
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
-- ing: anon calls ingest() with a payload of one made-up sms + charge (transactions.sms_id FK needs the raw_sms row) (SQL fragments: id, fee json value, amount, month ts); returns tx_added
create function pg_temp.ing(tid text, fee text, amt text default '100', ts text default '2001-03-10T12:00:00+02:00', tok text default 'zz-sync-token-0001') returns text language sql as $f$
  select format($q$select (public.ingest(%L::jsonb)->>'tx_added')::int$q$,
    format('{"token":"%s","accounts":[{"account_id":"ZZTEST:0001","bank":"CIB","type":"credit card"}],"sms":[{"sms_id":"%s","datetime":"%s","sender":"ZZTEST","text":"ZZTEST made-up","parsed":true}],"tx":[{"tx_id":"%s","datetime":"%s","bank":"CIB","account_id":"ZZTEST:0001","kind":"charge","currency":"EGP","amount":%s%s}]}', tok, tid, ts, tid, ts, amt, fee)) $f$;
-- mn: a manual-row insert as the session role (fee column and value as SQL fragments)
create function pg_temp.mn(fee text) returns text language sql as $f$ select format('insert into transactions (occurred_at, source, kind, currency, amount, description, account_id, category_override, fee_egp)
  values (now(), ''manual'', ''charge'', ''EGP'', 10, ''ZZTEST man'', ''ZZTEST:0001'', ''zz_test_a'', %s)', fee) $f$;
do $$
begin
  -- ===== schema =====
  perform pg_temp.s('018 fee_egp is numeric(12,2), nullable', $q$select (data_type = 'numeric' and numeric_precision = 12 and numeric_scale = 2 and is_nullable = 'YES')::int from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'fee_egp'$q$, 'positive');
  perform pg_temp.s('018 check transactions_fee_egp exists', $q$select count(*) from pg_constraint where conname = 'transactions_fee_egp' and conrelid = 'public.transactions'::regclass$q$, 'positive');
  perform pg_temp.s('018 v_monthly_totals: 19 columns, fees_egp then fee_count last', $q$select (count(*) = 19 and (array_agg(attname order by attnum))[18:19] = array['fees_egp','fee_count']::name[] and (array_agg(attname order by attnum))[1:3] = array['month','spent_egp','card_egp']::name[]) ::int from pg_attribute where attrelid = 'public.v_monthly_totals'::regclass and attnum > 0 and not attisdropped$q$, 'positive');
  perform pg_temp.s('018 v_transactions unchanged (still ends with worth_it, no fee_egp)', $q$select (select attname = 'worth_it' from pg_attribute where attrelid = 'public.v_transactions'::regclass and attnum > 0 order by attnum desc limit 1)::int * (not exists (select 1 from pg_attribute where attrelid = 'public.v_transactions'::regclass and attname = 'fee_egp'))::int$q$, 'positive');
  perform pg_temp.s('018 no insert/update grant on fee_egp for anon or authenticated', $q$select (not exists (select 1 from information_schema.role_column_grants where grantee in ('anon','authenticated','public') and table_name = 'transactions' and column_name = 'fee_egp' and privilege_type in ('INSERT','UPDATE')))::int$q$, 'positive');
  perform pg_temp.s('018 anon has no column grant on transactions', $q$select (not exists (select 1 from information_schema.role_column_grants where grantee = 'anon' and table_name = 'transactions'))::int$q$, 'positive');
  perform pg_temp.s('018 v_monthly_totals is security_invoker', $q$select (reloptions @> array['security_invoker=true'])::int from pg_class where oid = 'public.v_monthly_totals'::regclass$q$, 'positive');
  perform pg_temp.s('018 v_monthly_totals: owner/authenticated select, none for anon', $q$select (has_table_privilege('authenticated', 'public.v_monthly_totals', 'select') and not has_table_privilege('anon', 'public.v_monthly_totals', 'select'))::int$q$, 'positive');
  perform pg_temp.s('018 ingest: security definer, search_path public', $q$select (prosecdef and proconfig = array['search_path=public'])::int from pg_proc where oid = 'public.ingest(jsonb)'::regprocedure$q$, 'positive');
  perform pg_temp.s('018 ingest execute: anon yes, authenticated no, public no', $q$select (has_function_privilege('anon', 'public.ingest(jsonb)', 'execute') and not has_function_privilege('authenticated', 'public.ingest(jsonb)', 'execute') and not exists (select 1 from pg_proc p, aclexplode(p.proacl) a where p.oid = 'public.ingest(jsonb)'::regprocedure and a.grantee = 0))::int$q$, 'positive');
  -- ===== ingest: token still fails closed =====
  perform pg_temp.a('018 ingest wrong token raises', pg_temp.ing('zztest-f0', ',"fee_egp":5', tok => 'wrong'), 'raises');
  perform pg_temp.a('018 ingest empty token raises', pg_temp.ing('zztest-f0', ',"fee_egp":5', tok => ''), 'raises');
  perform pg_temp.s('018 nothing written by refused calls', $q$select count(*) from transactions where id = 'zztest-f0'$q$, 'zero');
  -- ===== ingest: fee rows (month 2001-03) =====
  perform pg_temp.a('018 ingest stores a charge with a fee (1 added)', pg_temp.ing('zztest-f1', ',"fee_egp":45.5', '1200'), 'positive');
  perform pg_temp.a('018 ingest: fee 0 accepted', pg_temp.ing('zztest-f2', ',"fee_egp":0', '300'), 'positive');
  perform pg_temp.a('018 ingest: old sync, no fee_egp key', pg_temp.ing('zztest-f3', '', '100'), 'positive');
  perform pg_temp.a('018 ingest: fee_egp JSON null', pg_temp.ing('zztest-f4', ',"fee_egp":null', '50'), 'positive');
  perform pg_temp.a('018 ingest: fee_egp empty string treated as null', pg_temp.ing('zztest-f5', ',"fee_egp":""', '20'), 'positive');
  perform pg_temp.a('018 ingest: fee as numeric string "7.25" accepted', pg_temp.ing('zztest-f6', ',"fee_egp":"7.25"', '10'), 'positive');
  perform pg_temp.s('018 rows: fee 45.50 / 0.00 / null / null / null / 7.25, all source sms', $q$select (count(*) = 6 and count(*) filter (where source = 'sms') = 6
    and count(*) filter (where id = 'zztest-f1' and fee_egp = 45.50) = 1 and count(*) filter (where id = 'zztest-f2' and fee_egp = 0) = 1
    and count(*) filter (where id in ('zztest-f3','zztest-f4','zztest-f5') and fee_egp is null) = 3 and count(*) filter (where id = 'zztest-f6' and fee_egp = 7.25) = 1)::int
    from transactions where id in ('zztest-f1','zztest-f2','zztest-f3','zztest-f4','zztest-f5','zztest-f6')$q$, 'positive');
  perform pg_temp.a('018 same fee row again: 0 added (idempotent)', pg_temp.ing('zztest-f1', ',"fee_egp":45.5', '1200'), 'zero');
  perform pg_temp.a('018 same id with another fee: 0 added, fee unchanged', pg_temp.ing('zztest-f1', ',"fee_egp":99', '1200'), 'zero');
  perform pg_temp.s('018 fee of f1 still 45.50', $q$select count(*) from transactions where id = 'zztest-f1' and fee_egp = 45.50$q$, 'positive');
  perform pg_temp.a('018 ingest: negative fee refused (check)', pg_temp.ing('zztest-f7', ',"fee_egp":-1', '10'), 'state:23514');
  perform pg_temp.a('018 ingest: fee -0.01 refused', pg_temp.ing('zztest-f7', ',"fee_egp":-0.01', '10'), 'state:23514');
  perform pg_temp.a('018 ingest: non-numeric fee refused', pg_temp.ing('zztest-f7', ',"fee_egp":"abc"', '10'), 'state:22P02');
  perform pg_temp.a('018 ingest: fee beyond numeric(12,2) refused', pg_temp.ing('zztest-f7', ',"fee_egp":10000000000', '10'), 'state:22003');
  perform pg_temp.s('018 refused rows wrote nothing', $q$select count(*) from transactions where id = 'zztest-f7'$q$, 'zero');
  -- month 2001-04: a charge, no fee
  perform pg_temp.a('018 ingest: april charge without fee', pg_temp.ing('zztest-g1', '', '80', '2001-04-10T12:00:00+02:00'), 'positive');
  -- ===== v_monthly_totals =====
  perform pg_temp.o('018 owner: 2001-03 fees_egp = 52.75 (45.50 + 0 + 7.25), fee_count = 3 (fee 0 counts, null does not)', $q$select (fees_egp = 52.75 and fee_count = 3)::int from v_monthly_totals where month = '2001-03'$q$, 'positive');
  perform pg_temp.o('018 owner: 2001-03 spent_egp = 1680.00, fees NOT added (no double count)', $q$select (spent_egp = 1680.00 and card_egp = 1680.00 and tx_count = 6)::int from v_monthly_totals where month = '2001-03'$q$, 'positive');
  perform pg_temp.o('018 owner: month with no fees: fees_egp null, fee_count 0', $q$select (fees_egp is null and fee_count = 0 and spent_egp = 80.00)::int from v_monthly_totals where month = '2001-04'$q$, 'positive');
  perform pg_temp.o('018 owner: fee_count is never null (all months)', $q$select count(*) from v_monthly_totals where fee_count is null$q$, 'zero');
  perform pg_temp.o('018 owner: one row per month (no join duplication)', $q$select count(*) from (select month from v_monthly_totals group by month having count(*) > 1) z$q$, 'zero');
  perform pg_temp.o('018 owner: v_spending/v_monthly_summary unchanged by fee (spend_amount = amount)', $q$select (spend_amount = 1200.00)::int from v_spending where id = 'zztest-f1'$q$, 'positive');
  perform pg_temp.o('018 owner: v_month_rates still works', $q$select count(*) * 0 from v_month_rates$q$, 'zero');
  perform pg_temp.x('018 non-owner sees no 2001 months in v_monthly_totals', $q$select count(*) from v_monthly_totals where month like '2001-%'$q$, 'zero');
  perform pg_temp.a('018 anon cannot read v_monthly_totals', 'select count(*) from v_monthly_totals', 'denied');
  -- month boundary by Cairo time: 2001-03-31 23:30 UTC is 2001-04-01 02:30 Cairo (+3 summer; +2 in March before DST) -> use 2001-03-31 22:30 UTC (Cairo Apr 1 00:30 +2)
  perform pg_temp.a('018 ingest: fee row at a Cairo month boundary (22:30 UTC on 31 March = 1 April Cairo)', pg_temp.ing('zztest-g2', ',"fee_egp":3', '30', '2001-03-31T22:30:00+00:00'), 'positive');
  perform pg_temp.o('018 that fee lands in 2001-04 (Cairo month), not 2001-03', $q$select ((select fees_egp from v_monthly_totals where month = '2001-04') = 3 and (select fee_count from v_monthly_totals where month = '2001-04') = 1 and (select fee_count from v_monthly_totals where month = '2001-03') = 3)::int$q$, 'positive');
  -- ===== read / write access =====
  perform pg_temp.o('018 owner reads fee_egp on transactions', $q$select count(*) from transactions where id = 'zztest-f1' and fee_egp = 45.50$q$, 'positive');
  perform pg_temp.x('018 non-owner sees no fee rows', $q$select count(fee_egp) from transactions where id like 'zztest-%'$q$, 'zero');
  perform pg_temp.a('018 anon cannot read fee_egp', 'select count(fee_egp) from transactions', 'denied');
  perform pg_temp.o('018 owner cannot update fee_egp (no grant)', pg_temp.cnt($q$update transactions set fee_egp = 1 where id = 'zztest-f1'$q$), 'denied');
  perform pg_temp.o('018 owner cannot clear fee_egp (no grant)', pg_temp.cnt($q$update transactions set fee_egp = null where id = 'zztest-f1'$q$), 'denied');
  perform pg_temp.x('018 non-owner cannot update fee_egp', pg_temp.cnt($q$update transactions set fee_egp = 1 where id = 'zztest-f1'$q$), 'denied');
  perform pg_temp.a('018 anon cannot update fee_egp', pg_temp.cnt($q$update transactions set fee_egp = 1 where id = 'zztest-f1'$q$), 'denied');
  perform pg_temp.o('018 owner cannot insert a manual row with fee_egp (no grant)', pg_temp.cnt(pg_temp.mn('5')), 'denied');
  perform pg_temp.o('018 owner cannot insert a manual row with fee_egp null written explicitly (no grant on the column)', pg_temp.cnt(pg_temp.mn('null')), 'denied');
  perform pg_temp.x('018 non-owner cannot insert a manual row with fee_egp', pg_temp.cnt(pg_temp.mn('5')), 'denied');
  perform pg_temp.a('018 anon cannot insert a row with fee_egp', pg_temp.cnt(pg_temp.mn('5')), 'denied');
  perform pg_temp.o('018 owner can still edit category and note on a fee row', pg_temp.cnt($q$update transactions set category_override = 'zz_test_a', note = 'ZZTEST' where id = 'zztest-f1'$q$), 'positive');
  perform pg_temp.s('018 fee row fee_egp survived that edit', $q$select count(*) from transactions where id = 'zztest-f1' and fee_egp = 45.50$q$, 'positive');
  -- ===== check constraint itself (session role bypasses grants and RLS) =====
  perform pg_temp.s('018 manual row with a fee refused by the check (source must be sms)', pg_temp.cnt(pg_temp.mn('5')), 'state:23514');
  perform pg_temp.s('018 manual row with fee 0 refused too', pg_temp.cnt(pg_temp.mn('0')), 'state:23514');
  perform pg_temp.s('018 manual row with a null fee ok', pg_temp.cnt(pg_temp.mn('null')), 'positive');
  perform pg_temp.s('018 setting a fee on that manual row refused', pg_temp.cnt($q$update transactions set fee_egp = 5 where description = 'ZZTEST man'$q$), 'state:23514');
  perform pg_temp.s('018 negative fee on an sms row refused', pg_temp.cnt($q$update transactions set fee_egp = -1 where id = 'zztest-f1'$q$), 'state:23514');
  perform pg_temp.s('018 changing an sms fee row to source manual refused', pg_temp.cnt($q$update transactions set source = 'manual' where id = 'zztest-f1'$q$), 'raises');
  perform pg_temp.s('018 fee on an sms row can be set to 0', pg_temp.cnt($q$update transactions set fee_egp = 0 where id = 'zztest-f1'$q$), 'positive');
  perform pg_temp.s('018 table-level: negative fee insert refused (23514)', pg_temp.cnt($q$insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, fee_egp) values ('zztest-h1', now(), 'CIB', 'ZZTEST:0001', 'charge', 'EGP', 10, -0.5)$q$), 'state:23514');
  perform pg_temp.s('018 table-level: sms insert with fee ok', pg_temp.cnt($q$insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, fee_egp) values ('zztest-h2', now(), 'CIB', 'ZZTEST:0001', 'charge', 'EGP', 10, 2)$q$), 'positive');
  perform pg_temp.s('018 that row has source sms by default', $q$select count(*) from transactions where id = 'zztest-h2' and source = 'sms'$q$, 'positive');
  -- ===== re-ingest backfill (review 155): month 2001-05, made-up rows =====
  perform pg_temp.a('018 backfill: b1 first synced without a fee', pg_temp.ing('zztest-b1', '', '500', '2001-05-10T12:00:00+02:00'), 'positive');
  perform pg_temp.a('018 backfill: re-ingest b1 with fee 12 fills it (counted in tx_added)', pg_temp.ing('zztest-b1', ',"fee_egp":12', '500', '2001-05-10T12:00:00+02:00'), 'positive');
  perform pg_temp.s('018 backfill: b1 fee now 12.00', $q$select count(*) from transactions where id = 'zztest-b1' and fee_egp = 12$q$, 'positive');
  perform pg_temp.a('018 backfill: b2 synced with fee 5', pg_temp.ing('zztest-b2', ',"fee_egp":5', '200', '2001-05-11T12:00:00+02:00'), 'positive');
  perform pg_temp.a('018 backfill: re-ingest b2 with fee 9: 0 counted', pg_temp.ing('zztest-b2', ',"fee_egp":9', '200', '2001-05-11T12:00:00+02:00'), 'zero');
  perform pg_temp.s('018 backfill: b2 fee stays 5.00', $q$select count(*) from transactions where id = 'zztest-b2' and fee_egp = 5$q$, 'positive');
  perform pg_temp.a('018 backfill: b3 synced without a fee', pg_temp.ing('zztest-b3', '', '300', '2001-05-12T12:00:00+02:00'), 'positive');
  perform pg_temp.a('018 backfill: re-ingest b3 with no fee key: 0 counted', pg_temp.ing('zztest-b3', '', '300', '2001-05-12T12:00:00+02:00'), 'zero');
  perform pg_temp.a('018 backfill: re-ingest b3 with fee JSON null: 0 counted', pg_temp.ing('zztest-b3', ',"fee_egp":null', '300', '2001-05-12T12:00:00+02:00'), 'zero');
  perform pg_temp.s('018 backfill: b3 fee still null', $q$select count(*) from transactions where id = 'zztest-b3' and fee_egp is null$q$, 'positive');
  perform pg_temp.a('018 backfill: b4 synced without a fee', pg_temp.ing('zztest-b4', '', '100', '2001-05-13T12:00:00+02:00'), 'positive');
  perform pg_temp.s('018 backfill: owner-style edit on b4 (category, note)', pg_temp.cnt($q$update transactions set category_override = 'zz_test_a', note = 'ZZTEST keep' where id = 'zztest-b4'$q$), 'positive');
  perform pg_temp.a('018 backfill: re-ingest b4 with fee 4 and a different amount, date and kind', replace(pg_temp.ing('zztest-b4', ',"fee_egp":4', '999', '2001-05-20T12:00:00+02:00'), '"kind":"charge"', '"kind":"refund"'), 'positive');
  perform pg_temp.s('018 backfill: b4 fee 4.00, every other column unchanged', $q$select count(*) from transactions where id = 'zztest-b4' and fee_egp = 4 and amount = 100
    and occurred_at = '2001-05-13T12:00:00+02:00'::timestamptz and kind = 'charge' and currency = 'EGP' and bank = 'CIB' and account_id = 'ZZTEST:0001'
    and source = 'sms' and merchant_id is null and category_override = 'zz_test_a' and note = 'ZZTEST keep'$q$, 'positive');
  perform pg_temp.a('018 backfill: re-ingest onto the manual row id with a fee: 0 counted, no error', pg_temp.ing((select id from transactions where description = 'ZZTEST man'), ',"fee_egp":6', '10'), 'zero');
  perform pg_temp.s('018 backfill: manual row fee still null', $q$select count(*) from transactions where description = 'ZZTEST man' and fee_egp is null$q$, 'positive');
  perform pg_temp.a('018 backfill: wrong token on re-ingest raises', pg_temp.ing('zztest-b3', ',"fee_egp":7', '300', '2001-05-12T12:00:00+02:00', 'wrong'), 'raises');
  perform pg_temp.s('018 backfill: b3 fee still null after refused call', $q$select count(*) from transactions where id = 'zztest-b3' and fee_egp is null$q$, 'positive');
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
