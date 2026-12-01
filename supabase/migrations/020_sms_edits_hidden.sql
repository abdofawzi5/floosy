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
