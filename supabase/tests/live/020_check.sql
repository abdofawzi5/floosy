-- Live check for migration 020 (SMS edits with bank values kept, hidden SMS rows, merchant rename), task 178.
-- Needs 001..019 live (guard below); 020 is embedded verbatim and skipped when already live (bank_values column exists).
-- check_embed.py proves it is byte-identical to supabase/migrations/020_sms_edits_hidden.sql.
-- ONE transaction, never commits: the first failed assertion raises '020 FAIL: <name> ...'; a clean run ends with
-- RAISE NOTICE '020 live check passed' and `rollback;`. Send as ONE execute_sql query. Only made-up data: ZZTEST ids,
-- fake token, months 2000-03..2000-05. owner = 00..a001, non-owner = 00..b002.
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regclass('public.checkins') is null or to_regclass('public.v_monthly_regret') is null
     or not exists (select 1 from pg_constraint where conname = 'transactions_statement_shape')
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'fee_egp')
     or to_regprocedure('public.set_fx_rates(jsonb)') is null then
    raise exception 'live guard: 001-019 are not live (016 statement shape, 018 fee_egp, v_monthly_regret or set_fx_rates missing); apply them first';
  end if;
end $g$;
do $mig$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'bank_values') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 020:live', true); return; end if;
  execute $sql020$
-- 020: SMS rows can be edited (kind, account, rate, description) with the bank's first value kept,
-- and SMS rows can be hidden. Design: docs/design/edit-transaction/DESIGN.md (task 176, approved).
-- NOT APPLIED by the task that wrote it (177). Task 180 applies it, after 019, with the owner's go-ahead.
--
-- What changes and why:
--   * Edit in place, keep originals. New column transactions.bank_values jsonb not null default '{}'.
--     Views, totals and the MCP server keep reading the real columns, so they show edited values with
--     no view rewrite for edits. bank_values holds the bank's first value of each edited field:
--       kind -> {"kind": <old kind>}
--       account -> {"account_id": <old id or null>, "bank": <old bank>} (both keys together)
--       description -> {"description": <old text or null>} (JSON null is a valid original; today every
--         SMS row has none)
--       rate -> {"fx_rate": <old rate>, "fx_source": <old source>} (both keys together)
--     Key present = field changed. Only transactions_guard writes it (rebuilt from OLD on every update,
--     '{}' on every insert); a client value is ignored and there is no grant on it.
--   * New column transactions.hidden boolean not null default false; check transactions_hidden_sms:
--     not hidden or source = 'sms'. Hidden rows leave every view (list below). Hide instead of delete:
--     the row stays, so a resync cannot bring it back as new.
--   * New check transactions_sms_description: an SMS description is null or not blank. Length is
--     already capped at 200 for every row (004 column check), as for manual rows (manual also needs it
--     non-blank, 011/016). The web form caps it at 120.
--   * Kinds: no new check. An SMS row can take any SMS kind; cash_expense is already refused for every
--     non-manual row by 004's transactions_cash_expense_manual, and transactions_kind_check (004) is
--     unchanged. declined is allowed both ways (it is an SMS kind). manual and statement shapes (016)
--     are untouched (they apply to their own sources only).
--   * fee_egp (018) needs no change: transactions_fee_egp only requires source = 'sms', not a kind, so
--     a fee stays on the row when its kind is edited and still counts in fees_egp (informational).
--
-- transactions_guard diff vs 016 (its latest definition):
--   1. New first step: bank_values := '{}' on INSERT, old.bank_values on UPDATE (client value ignored).
--   2. New SMS branch (old.source = 'sms'), before the 016 non-manual branch:
--      - frozen tuple is now (occurred_at, currency, amount, merchant_id, source, statement_ref,
--        statement_batch); message 'SMS transactions: amount, date, currency and merchant are read-only'.
--        Dropped from it for SMS rows: kind, account_id, description (and bank, which now follows the
--        account). fx_rate/fx_source, category_override, note, worth_it, fee_egp, hidden were never in it.
--      - kind, description, account_id, fx_rate: on the first change the OLD value is stored under its
--        key; when the new value equals the stored original the key is removed (that is the reset).
--      - account: bank := the new account's bank; back to the original account restores the original
--        bank (an SMS row may have had no account). Moving to "no account" is refused.
--      - rate: stored only when OLD had a rate (a pending row getting its first rate, by hand or by
--        set_fx_rates, is not an edit). The reset compares the rate only and restores the original
--        fx_source too, so typing the bank's rate back by hand equals a reset.
--   3. The 016 non-manual branch now applies to statement rows only; its tuple and message are 016's.
--   Manual rows: 016 behaviour. Trigger, security (invoker), search_path and revoke are unchanged.
--
-- Grants: only update (hidden) is new, to authenticated. kind, account_id (011), description, fx_rate,
--   fx_source (004) already had update grants. Nothing on bank_values (insert or update). Nothing to anon.
--   RLS: 003's owner_update (is_owner(), all columns) covers the new columns; 011's restrictive
--   manual_spending_category only constrains manual rows. No policy change.
--
-- Readers of public.transactions and what each got:
--   * v_transactions (015): where not t.hidden; two columns appended at the end: edited
--     (= source = 'sms' and bank_values <> '{}': only kind, account, rate and description are ever stored,
--     so category, tags, note, worth_it and merchant rename never count) and bank_values. Every view built
--     on it drops hidden rows with it: v_spending, v_monthly_summary, v_monthly_totals (s, f, p),
--     v_month_rates, v_monthly_regret. Those keep their expanded column lists (v.* is fixed at creation).
--   * v_monthly_totals (018): its e CTE (fees) reads the table directly; it gets "and not t.hidden".
--     Body otherwise 018's, same columns.
--   * v_review (011): join gets "and not t.hidden". Same columns, grant kept.
--   * pending_fx_dates, set_fx_rates (011): not changed. A hidden foreign row still gets its rate, so it
--     is right when unhidden; set_fx_rates only fills fx_rate is null rows, so it never overwrites an
--     edited rate (and a first rate is not an edit, see guard).
--   * ingest() (018): NOT changed. A resync cannot undo edits or un-hide: its transactions insert is
--     on conflict (id) do update set fee_egp only, and only when the stored fee is null; nothing else is
--     written. The guard then rebuilds bank_values from OLD, unchanged.
--   * delete_statement_batch (016): statement rows only, never hidden (check). add_cash_shortcut (017):
--     inserts manual rows only. Neither changed.
--   * Direct table reads by clients: the web reads transactions only to update/delete and (182) to list
--     hidden rows; the MCP server lists and matches through v_transactions.
--
-- Merchant rename needs no schema change (checked against the migrations that are live):
--   * merchants.id is the bank descriptor (001); display_name is the owner's name (010, check: trimmed,
--     1..80 chars, no control characters) with grant update (display_name, app_domain) to authenticated.
--   * ingest() (018) inserts merchants with on conflict (id) do nothing: a resync never makes a duplicate
--     and never overwrites a rename.
--   * Category rules match on merchants.id: merchants_categorise() calls rule_category(new.id) on insert;
--     reapply_rules() (run by rules_changed) calls rule_category(id). display_name is never read.
--
-- shortcut: subscriptions are rebuilt on the Mac from local SMS (sync.py subscriptions()), so a hidden
--   charge can still feed subscription detection and an edited kind is not seen there; upgrade when
--   subscriptions are computed in the database or the sync reads hidden ids back.
-- Open point (not changed here): MCP match_statement_rows reads v_transactions, so a hidden SMS row no
--   longer matches a statement line and could be imported again as a statement row.
--
-- Manual steps: none.

-- ---------- columns and checks ----------
alter table public.transactions
  add column bank_values jsonb not null default '{}',
  add column hidden boolean not null default false,
  add constraint transactions_hidden_sms check (not hidden or source = 'sms'),
  add constraint transactions_sms_description
    check (source <> 'sms' or description is null or btrim(description) <> '');

-- ---------- guard: SMS rows editable with originals kept; statement rows as 016 ----------
create or replace function public.transactions_guard() returns trigger
language plpgsql set search_path = '' as $$
declare b jsonb;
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
       (old.occurred_at, old.currency, old.amount, old.merchant_id, old.source,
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
        old.merchant_id, old.source, old.description, old.statement_ref, old.statement_batch) then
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
    -- A missing account gives null here; the FK and not-null then reject the row.
    new.bank := case when new.account_id is null and new.source = 'manual' then 'cash'
                     else (select a.bank from public.accounts a where a.id = new.account_id) end;
  end if;
  if tg_op = 'INSERT' and new.source = 'statement' then
    new.id := 'stmt:' || gen_random_uuid()::text;  -- 016: a column default cannot depend on source
  end if;
  return new;
end $$;
revoke all on function public.transactions_guard() from public, anon, authenticated;

-- ---------- grants (on top of 003, 004, 011, 013, 016; none on bank_values, nothing to anon) ----------
grant update (hidden) on public.transactions to authenticated;

-- ---------- v_transactions: 015's body, hidden rows out, edited and bank_values appended ----------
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
       t.worth_it,                                                -- 013: null = not rated
       (t.source = 'sms' and t.bank_values <> '{}'::jsonb) as edited,  -- 020: kind, account, rate or description
       t.bank_values                                              -- 020: the bank's first values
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
  ) x) g
where not t.hidden;  -- 020
grant select on public.v_transactions to authenticated;

-- ---------- v_monthly_totals: 018's body, hidden rows out of the fee CTE ----------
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
-- 018: fees stated in charge SMS; informational, already inside spent_egp. 020: hidden rows out.
e as (
  select to_char(t.occurred_at at time zone 'Africa/Cairo', 'YYYY-MM') as month,
         sum(t.fee_egp) fees_egp, count(*) fee_count
  from public.transactions t where t.fee_egp is not null and not t.hidden group by 1)
select coalesce(s.month, f.month) as month,
       s.spent_egp, s.card_egp, s.foreign_egp, s.foreign_count, s.cash_spent_egp, s.refunds_egp,
       s.subscriptions_egp, s.installments_egp, s.tx_count,
       f.cash_withdrawn_egp, f.transfers_out_egp, f.transfers_in_egp, f.salary_egp, f.card_repayments_egp,
       f.foreign_pending_count, p.foreign_pending,
       e.fees_egp, coalesce(e.fee_count, 0) as fee_count
from s full join f on f.month = s.month
left join p on p.month = coalesce(s.month, f.month)
left join e on e.month = coalesce(s.month, f.month);

-- ---------- v_review: 011's body, hidden rows out ----------
create or replace view public.v_review with (security_invoker = true) as
select m.id as merchant_id, count(t.id) filter (where t.kind = 'charge') tx_count,
       coalesce(sum(case when t.kind='charge' then t.amount when t.kind='refund' then -t.amount end)
                filter (where t.currency='EGP'), 0) total_egp,
       max(t.occurred_at)::date last_seen,
       (select body from public.raw_sms r where r.id = max(t.id)) example_sms
from public.merchants m
join public.transactions t on t.merchant_id = m.id and t.source = 'sms' and not t.hidden  -- 020
where m.category_id = 'uncategorised' and m.category_source <> 'manual'
group by m.id order by total_egp desc;
grant select on public.v_review to authenticated;

-- Self-check (run by hand after applying; all must return true):
--   select (select array_agg(attname order by attnum desc) from (select attname, attnum from pg_attribute
--           where attrelid = 'public.v_transactions'::regclass and attnum > 0 order by attnum desc limit 3) x)
--        = array['bank_values','edited','worth_it']::name[];
--   select has_column_privilege('authenticated', 'public.transactions', 'hidden', 'UPDATE')
--      and not has_column_privilege('authenticated', 'public.transactions', 'bank_values', 'UPDATE')
--      and not has_column_privilege('authenticated', 'public.transactions', 'bank_values', 'INSERT')
--      and not exists (select 1 from information_schema.role_column_grants
--                      where grantee = 'anon' and table_name = 'transactions');
--   select pg_get_constraintdef(oid) like '%sms%' from pg_constraint where conname = 'transactions_hidden_sms';
--
-- Behaviour check, made-up data only (ZZTEST ids, year 2000). One transaction that never commits. The
-- sync token is replaced inside it so ingest() can be called; rollback restores it.
--   begin;
--   update private.config set value = 'zztest-token' where key = 'ingest_token';
--   create temp table zz_p as select '{"token":"zztest-token",
--     "accounts":[{"account_id":"ZZTEST:0001","bank":"ZZTEST","type":"debit"},
--                 {"account_id":"ZZTEST:0002","bank":"ZZTEST","type":"credit"}],
--     "sms":[{"sms_id":"zztest-sms-1","datetime":"2000-03-05T10:00:00+02:00","sender":"ZZTEST",
--             "text":"made-up","parsed":true}],
--     "tx":[{"tx_id":"zztest-sms-1","datetime":"2000-03-05T10:00:00+02:00","bank":"ZZTEST",
--            "account_id":"ZZTEST:0001","kind":"charge","currency":"USD","amount":"10.00",
--            "merchant_id":"ZZTEST SHOP","fee_egp":"1.00"}]}'::jsonb p;
--   do $t$
--   declare id0 constant text := 'zztest-sms-1'; b jsonb; n int;
--   begin
--     perform public.ingest((select p from zz_p));
--     update public.transactions set fx_rate = 50, fx_source = 'api' where id = id0;    -- first rate
--     assert (select bank_values = '{}' from public.transactions where id = id0), 'first rate is an edit';
--     -- edit + originals kept (description from null); forged bank_values ignored
--     update public.transactions set kind = 'refund', account_id = 'ZZTEST:0002', description = 'Made-up shop',
--            fx_rate = 51, fx_source = 'manual', bank_values = '{"kind":"forged"}' where id = id0;
--     select bank_values into b from public.transactions where id = id0;
--     assert b = '{"kind":"charge","account_id":"ZZTEST:0001","bank":"ZZTEST","description":null,
--                  "fx_rate":50,"fx_source":"api"}'::jsonb, 'originals: ' || b::text;
--     assert (select edited from public.v_transactions where id = id0), 'edited false after edit';
--     update public.transactions set kind = 'xfer_out' where id = id0;                    -- first value stays
--     assert (select bank_values->>'kind' = 'charge' from public.transactions where id = id0), 'kind original lost';
--     -- ingest() replay of the same row leaves edits alone
--     perform public.ingest((select p from zz_p));
--     assert (select kind = 'xfer_out' and bank_values = b and fx_rate = 51
--             from public.transactions where id = id0), 'replay undid an edit';
--     -- reset removes keys; rate typed back by hand restores the bank's source
--     update public.transactions set kind = 'charge', account_id = 'ZZTEST:0001', description = null,
--            fx_rate = 50, fx_source = 'manual' where id = id0;
--     assert (select bank_values = '{}' and fx_source = 'api' and bank = 'ZZTEST'
--             from public.transactions where id = id0), 'reset left keys';
--     assert (select not edited from public.v_transactions where id = id0), 'edited after reset';
--     -- amount, date, currency, merchant still refused
--     begin update public.transactions set amount = 11 where id = id0; raise exception 'amount allowed';
--     exception when raise_exception then if sqlerrm not like 'SMS transactions:%' then raise; end if; end;
--     begin update public.transactions set occurred_at = occurred_at - interval '1 day' where id = id0;
--       raise exception 'date allowed';
--     exception when raise_exception then if sqlerrm not like 'SMS transactions:%' then raise; end if; end;
--     begin update public.transactions set currency = 'EUR' where id = id0; raise exception 'currency allowed';
--     exception when raise_exception then if sqlerrm not like 'SMS transactions:%' then raise; end if; end;
--     begin update public.transactions set merchant_id = null where id = id0; raise exception 'merchant allowed';
--     exception when raise_exception then if sqlerrm not like 'SMS transactions:%' then raise; end if; end;
--     -- note, category override, merchant rename alone: not edited
--     update public.transactions set note = 'made-up note',
--            category_override = (select id from public.categories order by id limit 1) where id = id0;
--     update public.merchants set display_name = 'Made-up name' where id = 'ZZTEST SHOP';
--     assert (select not edited and bank_values = '{}' from public.v_transactions where id = id0), 'edited by note';
--     -- hidden row out of every view
--     update public.transactions set category_override = null, worth_it = false, hidden = true where id = id0;
--     assert not exists (select 1 from public.v_transactions where id = id0), 'v_transactions';
--     assert not exists (select 1 from public.v_spending where id = id0), 'v_spending';
--     assert not exists (select 1 from public.v_monthly_summary where month = '2000-03'), 'v_monthly_summary';
--     assert not exists (select 1 from public.v_monthly_totals where month = '2000-03'), 'v_monthly_totals';
--     assert not exists (select 1 from public.v_month_rates where month = '2000-03'), 'v_month_rates';
--     assert not exists (select 1 from public.v_monthly_regret where month = '2000-03'), 'v_monthly_regret';
--     assert not exists (select 1 from public.v_review where merchant_id = 'ZZTEST SHOP'), 'v_review';
--     -- replay: still hidden, rename kept, no new merchant
--     select count(*) into n from public.merchants;
--     perform public.ingest((select p from zz_p));
--     assert (select hidden from public.transactions where id = id0), 'replay un-hid';
--     assert (select display_name = 'Made-up name' from public.merchants where id = 'ZZTEST SHOP'), 'rename lost';
--     assert (select count(*) from public.merchants) = n, 'replay added a merchant';
--     raise notice '020 self-check passed';
--   end $t$;
--   rollback;
$sql020$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 020:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
insert into private.config (key, value) values ('ingest_token', 'zz-sync-token-0001') on conflict (key) do update set value = excluded.value;
insert into categories (id, name, type) values ('uncategorised', 'Uncategorised', 'expense'), ('zz_test_a', 'ZZTEST Category A', 'expense') on conflict (id) do nothing;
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
-- u: update one transaction as who (o owner, x non-owner, a anon, s session); returns rows changed or ERR
create function pg_temp.u(who text, tid text, setc text) returns text language sql as $f$
  select pg_temp.run(case who when 'o' then 'authenticated' when 'x' then 'authenticated' when 'a' then 'anon' end,
    case who when 'o' then '00000000-0000-4000-8000-00000000a001' when 'x' then '00000000-0000-4000-8000-00000000b002' end,
    format('with r as (update public.transactions set %s where id = %L returning 1) select count(*) from r', setc, tid)) $f$;
-- q: select one scalar as the owner
create function pg_temp.q(p_sql text) returns text language sql as $f$
  select pg_temp.run('authenticated', '00000000-0000-4000-8000-00000000a001', p_sql) $f$;
-- s: select/DML as the session role
create function pg_temp.s(p_sql text) returns text language sql as $f$ select pg_temp.run(null, null, p_sql) $f$;
create function pg_temp.bv(tid text) returns jsonb language sql as $f$ select bank_values from public.transactions where id = tid $f$;
create function pg_temp.edited(tid text) returns text language sql as $f$ select pg_temp.q(format('select edited::text from public.v_transactions where id = %L', tid)) $f$;
-- must / eq: fail fast with a clear message; count the assertions
create function pg_temp.must(p_name text, p_ok boolean) returns void language plpgsql as $f$
begin
  if p_ok is not true then raise exception '020 FAIL: %', p_name; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
create function pg_temp.eq(p_name text, p_got text, p_want text) returns void language plpgsql as $f$
begin
  if p_got is distinct from p_want then raise exception '020 FAIL: % (got %, want %)', p_name, p_got, p_want; end if;
  perform set_config('live_check.n', (coalesce(nullif(current_setting('live_check.n', true), ''), '0')::int + 1)::text, true);
end $f$;
-- pay: an ingest() payload with one made-up sms + charge (null account or merchant leaves the key out)
create function pg_temp.pay(tid text, cur text, mer text, amt text, ts text, fee text default null, acct text default 'ZZTEST:0001') returns jsonb language sql as $f$
  select jsonb_build_object('token', 'zz-sync-token-0001',
    'accounts', jsonb_build_array(jsonb_build_object('account_id', 'ZZTEST:0001', 'bank', 'CIB', 'type', 'credit card'),
                                  jsonb_build_object('account_id', 'ZZTEST:0002', 'bank', 'HSBC', 'type', 'credit card')),
    'sms', jsonb_build_array(jsonb_build_object('sms_id', tid, 'datetime', ts, 'sender', 'ZZTEST', 'text', 'ZZTEST made-up', 'parsed', true)),
    'tx', jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('tx_id', tid, 'datetime', ts, 'bank', 'CIB', 'account_id', acct,
      'kind', 'charge', 'currency', cur, 'amount', amt, 'merchant_id', mer, 'fee_egp', fee)))) $f$;
-- ing: call ingest() as the session role; returns tx_added
create function pg_temp.ing(p jsonb) returns text language sql as $f$ select (public.ingest(p)->>'tx_added') $f$;

do $$
declare
  a1 constant text := 'zztest-a1'; a2 constant text := 'zztest-a2'; a3 constant text := 'zztest-a3'; a4 constant text := 'zztest-a4';
  h1 constant text := 'zztest-h1'; h2 constant text := 'zztest-h2'; m1 constant text := 'zztest-m1';
  ts3 constant text := '2000-03-05T10:00:00+02:00'; ts4 constant text := '2000-04-10T10:00:00+02:00';
  rid text; fixed text; snap jsonb; n int;
begin
  -- ===== setup: made-up SMS rows =====
  perform pg_temp.eq('setup a1 (USD, merchant, rate pending)', pg_temp.ing(pg_temp.pay(a1, 'USD', 'ZZTEST RENAME', '10.00', ts3)), '1');
  perform pg_temp.eq('setup a2 (EGP, no merchant)', pg_temp.ing(pg_temp.pay(a2, 'EGP', null, '100.00', ts3)), '1');
  perform pg_temp.eq('setup a3 (EGP, no account)', pg_temp.ing(pg_temp.pay(a3, 'EGP', null, '50.00', ts3, null, null)), '1');
  perform pg_temp.eq('setup a4 (EGP, no fee)', pg_temp.ing(pg_temp.pay(a4, 'EGP', null, '5.00', ts3)), '1');
  perform pg_temp.eq('setup: new rows start with empty bank_values and not hidden',
    pg_temp.s('select count(*) from public.transactions where id in (''zztest-a1'',''zztest-a2'',''zztest-a3'',''zztest-a4'') and bank_values = ''{}'' and not hidden'), '4');
  perform pg_temp.eq('setup: a3 has no account', pg_temp.s('select (account_id is null and bank = ''CIB'')::text from public.transactions where id = ''zztest-a3'''), 'true');
  perform pg_temp.eq('setup: merchant category by hand', pg_temp.s('update public.merchants set category_id = ''zz_test_a'' where id = ''ZZTEST RENAME'' returning 1'), '1');
  perform pg_temp.eq('setup: that merchant is manual', pg_temp.s('select category_source from public.merchants where id = ''ZZTEST RENAME'''), 'manual');

  -- ===== owner can change kind, account, description, note, category, hidden (row with and without merchant) =====
  foreach rid in array array[a1, a2] loop
    perform pg_temp.eq(rid || ': owner changes kind', pg_temp.u('o', rid, 'kind = ''xfer_out'''), '1');
    perform pg_temp.eq(rid || ': owner changes account', pg_temp.u('o', rid, 'account_id = ''ZZTEST:0002'''), '1');
    perform pg_temp.eq(rid || ': owner changes description', pg_temp.u('o', rid, 'description = ''ZZTEST made-up desc'''), '1');
    perform pg_temp.eq(rid || ': owner changes note', pg_temp.u('o', rid, 'note = ''ZZTEST note'''), '1');
    perform pg_temp.eq(rid || ': owner changes category', pg_temp.u('o', rid, 'category_override = ''zz_test_a'''), '1');
    perform pg_temp.eq(rid || ': owner hides', pg_temp.u('o', rid, 'hidden = true'), '1');
    perform pg_temp.must(rid || ': edited values stored',
      (select kind = 'xfer_out' and account_id = 'ZZTEST:0002' and bank = 'HSBC' and description = 'ZZTEST made-up desc' and note = 'ZZTEST note'
              and category_override = 'zz_test_a' and hidden from public.transactions where transactions.id = rid));
    perform pg_temp.eq(rid || ': owner unhides and resets everything in one update',
      pg_temp.u('o', rid, 'kind = ''charge'', account_id = ''ZZTEST:0001'', description = null, note = null, category_override = null, hidden = false'), '1');
    perform pg_temp.must(rid || ': reset leaves bank_values empty and bank restored',
      (select bank_values = '{}' and bank = 'CIB' and not hidden from public.transactions where transactions.id = rid));
  end loop;

  -- ===== amount, date, currency, merchant stay read-only; bank_values cannot be written =====
  foreach rid in array array[a1, a2] loop
    select to_jsonb(t) into snap from public.transactions t where t.id = rid;
    perform pg_temp.must(rid || ': owner amount refused by the guard', pg_temp.u('o', rid, 'amount = 11') like 'ERR:P0001:SMS transactions:%');
    perform pg_temp.must(rid || ': owner occurred_at refused by the guard', pg_temp.u('o', rid, 'occurred_at = occurred_at - interval ''1 day''') like 'ERR:P0001:SMS transactions:%');
    perform pg_temp.must(rid || ': owner currency refused', pg_temp.u('o', rid, 'currency = ''EUR''') like 'ERR:%');
    perform pg_temp.must(rid || ': owner merchant_id refused', pg_temp.u('o', rid, 'merchant_id = ''ZZTEST SHOP''') like 'ERR:%');
    perform pg_temp.must(rid || ': session role amount refused', pg_temp.u('s', rid, 'amount = 11') like 'ERR:P0001:SMS transactions:%');
    perform pg_temp.must(rid || ': session role date refused', pg_temp.u('s', rid, 'occurred_at = occurred_at - interval ''1 day''') like 'ERR:P0001:SMS transactions:%');
    perform pg_temp.must(rid || ': session role currency refused', pg_temp.u('s', rid, 'currency = ''EUR''') like 'ERR:P0001:SMS transactions:%');
    perform pg_temp.must(rid || ': session role merchant refused', pg_temp.u('s', rid, 'merchant_id = ''ZZTEST SHOP''') like 'ERR:P0001:SMS transactions:%');
    -- a2 has no merchant, so merchant_id = null is no change there and is allowed.
    perform pg_temp.must(rid || ': session role merchant cleared refused', case when rid = a1 then pg_temp.u('s', rid, 'merchant_id = null') like 'ERR:P0001:SMS transactions:%' else pg_temp.u('s', rid, 'merchant_id = null') = '1' end);
    perform pg_temp.must(rid || ': owner bank_values write denied (no grant)', pg_temp.u('o', rid, 'bank_values = ''{"kind":"forged"}''') like 'ERR:42501:%');
    perform pg_temp.eq(rid || ': session role bank_values alone has no effect', pg_temp.u('s', rid, 'bank_values = ''{"kind":"forged","x":1}'''), '1');
    perform pg_temp.must(rid || ': bank_values still empty', pg_temp.bv(rid) = '{}');
    perform pg_temp.eq(rid || ': forged bank_values with a real edit is ignored', pg_temp.u('s', rid, 'kind = ''refund'', bank_values = ''{"kind":"forged","x":1}'''), '1');
    perform pg_temp.must(rid || ': only the real original stored', pg_temp.bv(rid) = '{"kind":"charge"}');
    perform pg_temp.eq(rid || ': reset kind', pg_temp.u('o', rid, 'kind = ''charge'''), '1');
    perform pg_temp.must(rid || ': nothing else changed by refused updates', (select to_jsonb(t) = snap from public.transactions t where t.id = rid));
  end loop;
  perform pg_temp.s('insert into public.raw_sms (id, received_at, sender, body, parsed) values (''zztest-ins1'', now(), ''ZZTEST'', ''ZZTEST made-up'', true) returning 1');
  perform pg_temp.eq('insert with forged bank_values and hidden', pg_temp.s('with r as (insert into public.transactions (id, occurred_at, bank, account_id, kind, currency, amount, bank_values) values (''zztest-ins1'', now(), ''CIB'', ''ZZTEST:0001'', ''charge'', ''EGP'', 1, ''{"kind":"forged"}'') returning 1) select count(*) from r'), '1');
  perform pg_temp.must('insert ignores a client bank_values', pg_temp.bv('zztest-ins1') = '{}');

  -- ===== first edit stores the original; second edit keeps it; setting it back removes the key; edited flag =====
  perform pg_temp.u('o', a2, 'kind = ''xfer_out''');
  perform pg_temp.must('kind: first original stored', pg_temp.bv(a2) = '{"kind":"charge"}');
  perform pg_temp.eq('kind: edited true', pg_temp.edited(a2), 'true');
  perform pg_temp.u('o', a2, 'kind = ''atm''');
  perform pg_temp.must('kind: second edit keeps the first original', pg_temp.bv(a2) = '{"kind":"charge"}');
  perform pg_temp.u('o', a2, 'kind = ''charge''');
  perform pg_temp.must('kind: back to the original removes the key', pg_temp.bv(a2) = '{}');
  perform pg_temp.eq('kind: edited false again', pg_temp.edited(a2), 'false');

  perform pg_temp.u('o', a2, 'description = ''ZZTEST first''');
  perform pg_temp.must('description: original null stored as JSON null', pg_temp.bv(a2) = '{"description":null}');
  perform pg_temp.eq('description: edited true', pg_temp.edited(a2), 'true');
  perform pg_temp.u('o', a2, 'description = ''ZZTEST second''');
  perform pg_temp.must('description: second edit keeps the first original', pg_temp.bv(a2) = '{"description":null}');
  perform pg_temp.u('o', a2, 'description = null');
  perform pg_temp.must('description: back to null removes the key', pg_temp.bv(a2) = '{}');
  perform pg_temp.must('description: blank refused (sms check)', pg_temp.u('o', a2, 'description = ''   ''') like 'ERR:23514:%');
  perform pg_temp.must('description: over 200 chars refused', pg_temp.u('o', a2, 'description = repeat(''x'', 201)') like 'ERR:23514:%');
  perform pg_temp.must('description: nothing stored by refused edits', pg_temp.bv(a2) = '{}');
  perform pg_temp.u('o', a2, 'description = ''ZZTEST text''');
  perform pg_temp.u('o', a2, 'description = ''ZZTEST text2''');
  perform pg_temp.u('o', a2, 'description = ''ZZTEST text'', kind = ''refund''');
  perform pg_temp.must('description: two fields stored together', pg_temp.bv(a2) = '{"description":null,"kind":"charge"}');
  perform pg_temp.u('o', a2, 'description = null, kind = ''charge''');
  perform pg_temp.must('description and kind reset together', pg_temp.bv(a2) = '{}');

  -- account: bank follows, restored on reset
  perform pg_temp.u('o', a2, 'account_id = ''ZZTEST:0002''');
  perform pg_temp.must('account: original id and bank stored together', pg_temp.bv(a2) = '{"account_id":"ZZTEST:0001","bank":"CIB"}');
  perform pg_temp.eq('account: bank follows the new account', pg_temp.s('select bank from public.transactions where id = ''zztest-a2'''), 'HSBC');
  perform pg_temp.eq('account: edited true', pg_temp.edited(a2), 'true');
  perform pg_temp.must('account: moving to no account refused', pg_temp.u('o', a2, 'account_id = null') like 'ERR:P0001:an SMS transaction can only move%');
  perform pg_temp.must('account: moving to a missing account refused', pg_temp.u('o', a2, 'account_id = ''ZZTEST:9999''') ~ '^ERR:2350[23]');
  perform pg_temp.must('account: refused moves changed nothing', pg_temp.bv(a2) = '{"account_id":"ZZTEST:0001","bank":"CIB"}'
    and pg_temp.s('select bank from public.transactions where id = ''zztest-a2''') = 'HSBC');
  perform pg_temp.u('o', a2, 'account_id = ''ZZTEST:0001''');
  perform pg_temp.must('account: reset removes both keys', pg_temp.bv(a2) = '{}');
  perform pg_temp.eq('account: bank restored on reset', pg_temp.s('select bank from public.transactions where id = ''zztest-a2'''), 'CIB');
  perform pg_temp.eq('account: edited false after reset', pg_temp.edited(a2), 'false');
  -- a row that had no account: original null kept, reset to null allowed
  perform pg_temp.u('o', a3, 'account_id = ''ZZTEST:0002''');
  perform pg_temp.must('account from none: original stored as null', pg_temp.bv(a3) = '{"account_id":null,"bank":"CIB"}');
  perform pg_temp.eq('account from none: bank follows', pg_temp.s('select bank from public.transactions where id = ''zztest-a3'''), 'HSBC');
  perform pg_temp.eq('account from none: back to no account', pg_temp.u('o', a3, 'account_id = null'), '1');
  perform pg_temp.must('account from none: reset clean', pg_temp.bv(a3) = '{}'
    and pg_temp.s('select (account_id is null and bank = ''CIB'')::text from public.transactions where id = ''zztest-a3''') = 'true');

  -- rate (a1 is USD): first rate on a pending row is not an edit
  perform pg_temp.eq('rate: first rate on a pending row', pg_temp.u('o', a1, 'fx_rate = 50, fx_source = ''api'''), '1');
  perform pg_temp.must('rate: first rate stores nothing', pg_temp.bv(a1) = '{}');
  perform pg_temp.eq('rate: first rate is not edited', pg_temp.edited(a1), 'false');
  perform pg_temp.u('o', a1, 'fx_rate = 51, fx_source = ''manual''');
  perform pg_temp.must('rate: change stores rate and source', pg_temp.bv(a1) = '{"fx_rate":50,"fx_source":"api"}');
  perform pg_temp.eq('rate: edited true', pg_temp.edited(a1), 'true');
  perform pg_temp.u('o', a1, 'fx_rate = 52, fx_source = ''manual''');
  perform pg_temp.must('rate: second change keeps the first original', pg_temp.bv(a1) = '{"fx_rate":50,"fx_source":"api"}');
  perform pg_temp.u('o', a1, 'fx_rate = 50, fx_source = ''manual''');
  perform pg_temp.must('rate: typing the bank rate back removes the keys', pg_temp.bv(a1) = '{}');
  perform pg_temp.eq('rate: bank source restored', pg_temp.s('select fx_source from public.transactions where id = ''zztest-a1'''), 'api');
  perform pg_temp.eq('rate: edited false after reset', pg_temp.edited(a1), 'false');
  perform pg_temp.eq('rate: amount_egp follows the rate', pg_temp.s('select amount_egp::text from public.transactions where id = ''zztest-a1'''), '500.00');

  -- note, category override, tag, merchant rename alone: not an edit
  perform pg_temp.u('o', a2, 'note = ''ZZTEST n'', category_override = ''zz_test_a''');
  perform pg_temp.s('insert into public.tags (id, name, name_ar, color) values (''zztest-tag-e'', ''ZZTEST Tag E'', ''ZZTEST E'', 1) returning 1');
  perform pg_temp.s('insert into public.transaction_tags (transaction_id, tag_id) values (''zztest-a2'', ''zztest-tag-e''), (''zztest-a1'', ''zztest-tag-e'') returning 1');
  perform pg_temp.eq('merchant rename by owner', pg_temp.q('with r as (update public.merchants set display_name = ''ZZTEST Renamed'' where id = ''ZZTEST RENAME'' returning 1) select count(*) from r'), '1');
  perform pg_temp.eq('a2 note + category + tag: not edited', pg_temp.edited(a2), 'false');
  perform pg_temp.eq('a1 tag + merchant rename: not edited', pg_temp.edited(a1), 'false');
  perform pg_temp.must('bank_values empty after those', pg_temp.bv(a1) = '{}' and pg_temp.bv(a2) = '{}');
  perform pg_temp.u('o', a2, 'note = null, category_override = null');

  -- manual and statement rows: hidden refused, statement read-only, manual kept as 016
  perform pg_temp.s('insert into public.transactions (occurred_at, source, kind, currency, amount, description, account_id, category_override) values (now(), ''manual'', ''charge'', ''EGP'', 10, ''ZZTEST man'', ''ZZTEST:0001'', ''zz_test_a'') returning 1');
  perform pg_temp.s('insert into public.transactions (occurred_at, source, kind, currency, amount, account_id, statement_ref, statement_batch) values (''2000-03-06T10:00:00+02:00'', ''statement'', ''charge'', ''EGP'', 40, ''ZZTEST:0001'', ''CIB:zztest-stmt-1'', gen_random_uuid()) returning 1');
  perform pg_temp.must('manual row: hidden true refused (owner)', pg_temp.q('with r as (update public.transactions set hidden = true where description = ''ZZTEST man'' returning 1) select count(*) from r') like 'ERR:23514:%');
  perform pg_temp.must('manual row: hidden true refused (session)', pg_temp.s('with r as (update public.transactions set hidden = true where description = ''ZZTEST man'' returning 1) select count(*) from r') like 'ERR:23514:%');
  perform pg_temp.must('statement row: hidden true refused (owner)', pg_temp.q('with r as (update public.transactions set hidden = true where statement_ref = ''CIB:zztest-stmt-1'' returning 1) select count(*) from r') like 'ERR:23514:%');
  perform pg_temp.must('statement row: hidden true refused (session)', pg_temp.s('with r as (update public.transactions set hidden = true where statement_ref = ''CIB:zztest-stmt-1'' returning 1) select count(*) from r') like 'ERR:23514:%');
  perform pg_temp.must('statement row: kind still read-only', pg_temp.q('with r as (update public.transactions set kind = ''refund'' where statement_ref = ''CIB:zztest-stmt-1'' returning 1) select count(*) from r') like 'ERR:P0001:bank transactions are read-only%');
  perform pg_temp.must('statement row: account still read-only', pg_temp.q('with r as (update public.transactions set account_id = ''ZZTEST:0002'' where statement_ref = ''CIB:zztest-stmt-1'' returning 1) select count(*) from r') like 'ERR:P0001:bank transactions are read-only%');
  perform pg_temp.must('statement row: description still read-only', pg_temp.q('with r as (update public.transactions set description = ''ZZTEST x'' where statement_ref = ''CIB:zztest-stmt-1'' returning 1) select count(*) from r') like 'ERR:P0001:bank transactions are read-only%');
  perform pg_temp.eq('statement row: bank_values empty', pg_temp.s('select count(*) from public.transactions where statement_ref = ''CIB:zztest-stmt-1'' and bank_values = ''{}'' and not hidden'), '1');
  perform pg_temp.eq('manual row: bank_values empty and edits keep 016 behaviour', pg_temp.q('with r as (update public.transactions set description = ''ZZTEST man2'' where description = ''ZZTEST man'' returning 1) select count(*) from r'), '1');
  perform pg_temp.eq('manual row: bank_values still empty', pg_temp.s('select count(*) from public.transactions where description = ''ZZTEST man2'' and bank_values = ''{}'' and not hidden and not (select edited from public.v_transactions where description = ''ZZTEST man2'')'), '1');
  perform pg_temp.must('manual row: hidden false still allowed', pg_temp.q('with r as (update public.transactions set hidden = false where description = ''ZZTEST man2'' returning 1) select count(*) from r') = '1');

  -- anon and non-owner
  foreach fixed in array array['hidden = true', 'kind = ''atm''', 'account_id = ''ZZTEST:0002''', 'description = ''ZZTEST anon''', 'fx_rate = 60, fx_source = ''manual''', 'bank_values = ''{}''', 'note = ''x''', 'category_override = ''zz_test_a''', 'worth_it = true'] loop
    perform pg_temp.must('anon cannot update: ' || fixed, pg_temp.u('a', a1, fixed) like 'ERR:42501:%');
    perform pg_temp.eq('non-owner changes 0 rows: ' || fixed, pg_temp.u('x', a1, replace(fixed, 'bank_values = ''{}''', 'note = ''x''')), '0');
  end loop;
  perform pg_temp.must('anon cannot select bank_values/hidden', pg_temp.run('anon', null, 'select count(hidden) from public.transactions') like 'ERR:42501:%');
  perform pg_temp.must('anon has no column grant on transactions', not exists (select 1 from information_schema.role_column_grants where grantee = 'anon' and table_name = 'transactions'));
  perform pg_temp.must('authenticated: hidden update yes, bank_values none',
    has_column_privilege('authenticated', 'public.transactions', 'hidden', 'UPDATE')
    and not has_column_privilege('authenticated', 'public.transactions', 'bank_values', 'UPDATE')
    and not has_column_privilege('authenticated', 'public.transactions', 'bank_values', 'INSERT'));
  perform pg_temp.must('v_transactions ends with worth_it, edited, bank_values', (select array_agg(attname order by attnum desc) from (select attname, attnum from pg_attribute
    where attrelid = 'public.v_transactions'::regclass and attnum > 0 order by attnum desc limit 3) z) = array['bank_values','edited','worth_it']::name[]);

  -- ===== hidden rows leave every view; totals change by exactly the row =====
  perform pg_temp.eq('h1 ingested', pg_temp.ing(pg_temp.pay(h1, 'EGP', 'ZZTEST SHOP', '70.00', ts4, '3.00')), '1');
  perform pg_temp.eq('h2 ingested', pg_temp.ing(pg_temp.pay(h2, 'EGP', null, '30.00', '2000-04-11T10:00:00+02:00')), '1');
  perform pg_temp.eq('m1 ingested', pg_temp.ing(pg_temp.pay(m1, 'USD', null, '20.00', '2000-05-10T10:00:00+02:00')), '1');
  perform pg_temp.s('update public.transactions set worth_it = false, fx_rate = case when id = ''zztest-m1'' then 50 end, fx_source = case when id = ''zztest-m1'' then ''api'' end where id in (''zztest-h1'', ''zztest-m1'') returning 1');
  perform pg_temp.eq('before: v_transactions has h1 and m1', pg_temp.q('select count(*) from public.v_transactions where id in (''zztest-h1'', ''zztest-m1'')'), '2');
  perform pg_temp.eq('before: v_spending month 04', pg_temp.q('select sum(spend_amount) from public.v_spending where month = ''2000-04'''), '100.00');
  perform pg_temp.eq('before: v_monthly_summary month 04', pg_temp.q('select sum(spent_egp) from public.v_monthly_summary where month = ''2000-04'''), '100.00');
  perform pg_temp.eq('before: v_monthly_totals month 04 spent, fees', pg_temp.q('select spent_egp || '' '' || fees_egp || '' '' || fee_count from public.v_monthly_totals where month = ''2000-04'''), '100.00 3.00 1');
  perform pg_temp.eq('before: v_monthly_regret month 04', pg_temp.q('select regret_egp from public.v_monthly_regret where month = ''2000-04'''), '70.00');
  perform pg_temp.eq('before: v_review has the merchant', pg_temp.q('select count(*) from public.v_review where merchant_id = ''ZZTEST SHOP'''), '1');
  perform pg_temp.eq('before: month 05 in v_monthly_totals, v_monthly_summary, v_month_rates, v_monthly_regret',
    pg_temp.q('select (select count(*) from public.v_monthly_totals where month = ''2000-05'') || ''/'' || (select count(*) from public.v_monthly_summary where month = ''2000-05'')
      || ''/'' || (select count(*) from public.v_month_rates where month = ''2000-05'') || ''/'' || (select count(*) from public.v_monthly_regret where month = ''2000-05'')'), '1/1/1/1');
  perform pg_temp.eq('owner hides h1', pg_temp.u('o', h1, 'hidden = true'), '1');
  perform pg_temp.eq('owner hides m1', pg_temp.u('o', m1, 'hidden = true'), '1');
  perform pg_temp.eq('after: v_transactions has neither', pg_temp.q('select count(*) from public.v_transactions where id in (''zztest-h1'', ''zztest-m1'')'), '0');
  perform pg_temp.eq('after: v_spending has neither', pg_temp.q('select count(*) from public.v_spending where id in (''zztest-h1'', ''zztest-m1'')'), '0');
  perform pg_temp.eq('after: v_spending month 04 down by exactly 70', pg_temp.q('select sum(spend_amount) from public.v_spending where month = ''2000-04'''), '30.00');
  perform pg_temp.eq('after: v_monthly_summary month 04 down by exactly 70', pg_temp.q('select sum(spent_egp) from public.v_monthly_summary where month = ''2000-04'''), '30.00');
  perform pg_temp.eq('after: v_monthly_totals month 04 spent, fees (fee gone too), tx_count', pg_temp.q('select spent_egp || '' '' || coalesce(fees_egp::text, ''null'') || '' '' || fee_count || '' '' || tx_count from public.v_monthly_totals where month = ''2000-04'''), '30.00 null 0 1');
  perform pg_temp.eq('after: v_monthly_regret month 04 gone', pg_temp.q('select count(*) from public.v_monthly_regret where month = ''2000-04'''), '0');
  perform pg_temp.eq('after: v_review gone', pg_temp.q('select count(*) from public.v_review where merchant_id = ''ZZTEST SHOP'''), '0');
  perform pg_temp.eq('after: month 05 gone from totals, summary, rates, regret',
    pg_temp.q('select (select count(*) from public.v_monthly_totals where month = ''2000-05'') || ''/'' || (select count(*) from public.v_monthly_summary where month = ''2000-05'')
      || ''/'' || (select count(*) from public.v_month_rates where month = ''2000-05'') || ''/'' || (select count(*) from public.v_monthly_regret where month = ''2000-05'')'), '0/0/0/0');
  perform pg_temp.eq('the hidden rows still exist in the table', pg_temp.s('select count(*) from public.transactions where id in (''zztest-h1'', ''zztest-m1'') and hidden'), '2');
  perform pg_temp.eq('owner can still read hidden rows from the table', pg_temp.q('select count(*) from public.transactions where id in (''zztest-h1'', ''zztest-m1'') and hidden'), '2');
  perform pg_temp.eq('owner unhides h1', pg_temp.u('o', h1, 'hidden = false'), '1');
  perform pg_temp.eq('unhidden: totals back to 100, fee 3', pg_temp.q('select spent_egp || '' '' || fees_egp from public.v_monthly_totals where month = ''2000-04'''), '100.00 3.00');
  perform pg_temp.eq('unhidden: v_review back', pg_temp.q('select count(*) from public.v_review where merchant_id = ''ZZTEST SHOP'''), '1');
  perform pg_temp.u('o', h1, 'hidden = true');

  -- ===== resync (ingest again, as --full does) leaves edits, bank_values and hidden alone, still fills a null fee =====
  perform pg_temp.u('o', a2, 'kind = ''xfer_out'', account_id = ''ZZTEST:0002'', description = ''ZZTEST resync'', note = ''ZZTEST n'', category_override = ''zz_test_a'', hidden = true');
  perform pg_temp.u('o', a1, 'fx_rate = 55, fx_source = ''manual''');
  perform pg_temp.u('o', a4, 'kind = ''refund''');
  select to_jsonb(t) into snap from public.transactions t where t.id = a2;
  perform pg_temp.eq('resync: unchanged rows add nothing', pg_temp.ing(pg_temp.pay(a2, 'EGP', null, '100.00', ts3)), '0');
  perform pg_temp.ing(pg_temp.pay(a1, 'USD', 'ZZTEST RENAME', '10.00', ts3));
  perform pg_temp.ing(pg_temp.pay(h1, 'EGP', 'ZZTEST SHOP', '70.00', ts4, '3.00'));
  perform pg_temp.ing(pg_temp.pay(a3, 'EGP', null, '50.00', ts3, null, null));
  perform pg_temp.must('resync: edited and hidden a2 identical', (select to_jsonb(t) = snap from public.transactions t where t.id = a2));
  perform pg_temp.must('resync: hidden a2 still hidden with its bank_values', pg_temp.bv(a2) = '{"kind":"charge","account_id":"ZZTEST:0001","bank":"CIB","description":null}'
    and (select hidden from public.transactions where transactions.id = a2));
  perform pg_temp.eq('resync: a4 gets its missing fee (counted)', pg_temp.ing(pg_temp.pay(a4, 'EGP', null, '5.00', ts3, '2.50')), '1');
  perform pg_temp.must('resync: a4 fee filled, kind edit and bank_values kept',
    (select fee_egp = 2.50 and kind = 'refund' and bank_values = '{"kind":"charge"}' from public.transactions t where t.id = a4));
  perform pg_temp.must('resync: a1 rate edit kept', pg_temp.bv(a1) = '{"fx_rate":50,"fx_source":"api"}' and (select fx_rate = 55 from public.transactions where transactions.id = a1));
  perform pg_temp.must('resync: h1 still hidden, fee kept', (select hidden and fee_egp = 3.00 from public.transactions where transactions.id = h1));
  perform pg_temp.eq('resync as anon with the token works and adds nothing', pg_temp.run('anon', null, format('select (public.ingest(%L::jsonb)->>''tx_added'')', pg_temp.pay(a2, 'EGP', null, '100.00', ts3))), '0');
  perform pg_temp.must('resync as anon left a2 identical', (select to_jsonb(t) = snap from public.transactions t where t.id = a2));

  -- ===== merchant rename: survives ingest, no duplicate, category kept; rules change leaves display_name alone =====
  perform pg_temp.eq('rename: shown name set', pg_temp.s('select display_name from public.merchants where id = ''ZZTEST RENAME'''), 'ZZTEST Renamed');
  select count(*) into n from public.merchants;
  perform pg_temp.eq('rename: replay with a new row for that merchant adds the row', pg_temp.ing(pg_temp.pay('zztest-a5', 'EGP', 'ZZTEST RENAME', '9.00', ts3)), '1');
  perform pg_temp.ing(pg_temp.pay(a1, 'USD', 'ZZTEST RENAME', '10.00', ts3));
  perform pg_temp.eq('rename: display_name kept', pg_temp.s('select display_name from public.merchants where id = ''ZZTEST RENAME'''), 'ZZTEST Renamed');
  perform pg_temp.must('rename: merchant count unchanged', (select count(*) from public.merchants) = n);
  perform pg_temp.eq('rename: category kept', pg_temp.s('select category_id || '' '' || category_source from public.merchants where id = ''ZZTEST RENAME'''), 'zz_test_a manual');
  perform pg_temp.eq('rename: owner renames the other merchant', pg_temp.q('with r as (update public.merchants set display_name = ''ZZTEST Shop renamed'' where id = ''ZZTEST SHOP'' returning 1) select count(*) from r'), '1');
  perform pg_temp.eq('rules: shop is uncategorised before', pg_temp.s('select category_id from public.merchants where id = ''ZZTEST SHOP'''), 'uncategorised');
  perform pg_temp.s('insert into public.rules (priority, pattern, category_id, note) values (1, ''ZZTEST SHOP'', ''zz_test_a'', ''ZZTEST rule'') returning 1');
  perform pg_temp.eq('rules: rules_changed re-categorised the merchant', pg_temp.s('select category_id from public.merchants where id = ''ZZTEST SHOP'''), 'zz_test_a');
  perform pg_temp.eq('rules: display_name untouched by the rules change', pg_temp.s('select display_name from public.merchants where id = ''ZZTEST SHOP'''), 'ZZTEST Shop renamed');
  perform pg_temp.eq('rules: manual merchant and its name untouched', pg_temp.s('select category_id || '' '' || display_name from public.merchants where id = ''ZZTEST RENAME'''), 'zz_test_a ZZTEST Renamed');
  perform pg_temp.eq('rules: still no duplicate merchant after replay', pg_temp.ing(pg_temp.pay(h1, 'EGP', 'ZZTEST SHOP', '70.00', ts4, '3.00')), '0');
  perform pg_temp.must('rules: merchant count still n + 0', (select count(*) from public.merchants) = n);

  -- Deliberate error, as the other live checks: execute_sql shows it and nothing can be saved.
  raise exception '020 PASS: % assertions, 0 FAIL (%)', current_setting('live_check.n', true), current_setting('live_check.applied', true);
end $$;
rollback;
