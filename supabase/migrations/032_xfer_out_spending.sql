-- 032: an outgoing transfer counts as spending when the owner categorised or tagged it (task 337).
-- NOT APPLIED by the task that wrote it (337). The main session applies it after review, with the
-- owner's go-ahead.
--
-- What changes and why:
--   * Rule (only here; the web and MCP read the result): an xfer_out row is spending when
--     (a) category_override is set and is not 'transfer_out', or (b) it has at least one hand-added
--     tag (a transaction_tags row). Inherited category, range and account tags do not count. The view
--     computes it live, so removing the override or the last hand tag makes it non-spending again.
--   * v_transactions: 030's body, same columns, same order, plus is_spend appended at the end
--     (true for charge, refund, cash_expense and spending xfer_out). spend_amount: amount_egp for
--     charge, cash_expense and spending xfer_out, -amount_egp for refund, else 0. A pending foreign
--     spending xfer_out gives null, like a charge. Category precedence is unchanged: with (a) the
--     override wins, with (b) only the row stays under 'transfer_out'.
--   * v_spending: an explicit column list equal to its frozen one (004's v.* plus category_name and
--     category_type), because v.* would now pull is_spend in before category_name. The filter also
--     lets in spending xfer_out rows whose category is not an expense type (a tagged-only transfer
--     counts under 'transfer_out'). v_monthly_summary, v_month_rates, v_merchants and v_accounts
--     follow with no change of their own. v_monthly_regret (charge and cash_expense) and v_review
--     (charge per merchant) are not spending totals and stay as they are.
--   * v_monthly_totals: 020's body. spent_egp gains spending transfers through v_spending;
--     transfers_spent_egp is appended at the end; transfers_out_egp counts only non-spending
--     transfers, so no transfer is counted twice in the money-flow numbers.
--   * security_invoker stays on. Grants: unchanged (select to authenticated, restated). No RLS or
--     ingest() change. Manual steps: none.

-- ---------- v_transactions: 030's body, plus is_spend ----------
create or replace view public.v_transactions with (security_invoker = true) as
select t.id, t.occurred_at, t.bank, t.account_id, t.kind, t.currency, t.amount, t.merchant_id,
       t.category_override, t.note, t.source, t.description, t.fx_rate, t.fx_source, t.amount_egp,
       t.sms_id,
       c.category_id,
       to_char(t.occurred_at at time zone 'Africa/Cairo', 'YYYY-MM') as month,
       -- EGP. Non-spending rows are 0; a pending foreign row gives null.
       case when t.kind = 'refund' then -t.amount_egp
            when sp.is_spend then t.amount_egp else 0 end as spend_amount,
       (t.currency <> 'EGP' and t.amount_egp is null and t.kind <> 'declined') as rate_pending,  -- spending and flow rows
       coalesce(g.tag_ids, '{}')           as tag_ids,            -- hand-added, category, range and account
       coalesce(g.inherited_tag_ids, '{}') as inherited_tag_ids,  -- category, range and account, minus hand-added
       t.worth_it,                                                -- 013: null = not rated
       (t.source = 'sms' and t.bank_values <> '{}'::jsonb) as edited,  -- 020: kind, account, rate or description
       t.bank_values,                                             -- 020: the bank's first values
       t.subscription_link_id,                                    -- 030 (028): null = not a subscription
       t.subscription_link_source,                                -- 030 (028): auto, manual or claude
       sp.is_spend                                                -- 032: counts in spend_amount
from public.transactions t
left join public.merchants m on m.id = t.merchant_id
left join public.subscription_links sl on sl.id = t.subscription_link_id  -- 030: by the stored id
cross join lateral (
  select coalesce(t.category_override,
                  case t.kind when 'atm' then 'cash' when 'xfer_out' then 'transfer_out'
                              when 'xfer_in' then 'transfer_in' when 'salary' then 'salary'
                              when 'card_payment' then 'card_repayment' end,
                  sl.category_id,  -- 030 (D2)
                  m.category_id, 'uncategorised') as category_id) c
cross join lateral (
  -- 032: the one place the rule lives. coalesce keeps it a plain true/false.
  select t.kind in ('charge','refund','cash_expense')
         or (t.kind = 'xfer_out'
             and (coalesce(t.category_override, 'transfer_out') <> 'transfer_out'
                  or exists (select 1 from public.transaction_tags h where h.transaction_id = t.id))) as is_spend) sp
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
    union all
    select ag.tag_id, false from public.account_tags ag  -- 027
    where ag.account_id = t.account_id
      and not exists (select 1 from public.transaction_tags h where h.transaction_id = t.id and h.tag_id = ag.tag_id)
  ) x) g
where not t.hidden;  -- 020
grant select on public.v_transactions to authenticated;

-- ---------- v_spending: 004's frozen columns, by name; spending transfers let in ----------
create or replace view public.v_spending with (security_invoker = true) as
select v.id, v.occurred_at, v.bank, v.account_id, v.kind, v.currency, v.amount, v.merchant_id,
       v.category_override, v.note, v.source, v.description, v.fx_rate, v.fx_source, v.amount_egp,
       v.sms_id, v.category_id, v.month, v.spend_amount, v.rate_pending,
       c.name as category_name, c.type as category_type
from public.v_transactions v join public.categories c on c.id = v.category_id
where v.spend_amount <> 0 and (c.type in ('expense','installment') or v.kind = 'xfer_out');  -- 032
grant select on public.v_spending to authenticated;

-- ---------- v_monthly_totals: 020's body, plus transfers_spent_egp ----------
-- spent_egp = card_egp + foreign_egp + cash_spent_egp + transfers_spent_egp - refunds_egp (each coalesced to 0).
-- transfers_out_egp counts only non-spending transfers; spending ones are in transfers_spent_egp.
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
         count(*) filter (where kind <> 'refund') tx_count,
         sum(spend_amount) filter (where kind='xfer_out') transfers_spent_egp  -- 032
  from public.v_spending group by month),
f as (
  select month,
         sum(amount_egp) filter (where kind='atm') cash_withdrawn_egp,
         sum(amount_egp) filter (where kind='xfer_out' and not is_spend) transfers_out_egp,  -- 032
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
       e.fees_egp, coalesce(e.fee_count, 0) as fee_count,
       s.transfers_spent_egp  -- 032
from s full join f on f.month = s.month
left join p on p.month = coalesce(s.month, f.month)
left join e on e.month = coalesce(s.month, f.month);
grant select on public.v_monthly_totals to authenticated;
