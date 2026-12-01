-- 030: a transaction linked to a subscription counts under that subscription's category (D2), and the
-- web can read the link from v_transactions.
-- NOT APPLIED by the task that wrote it (282). Task 274 applies it, after 028, 029 and review 273, with
-- the owner's go-ahead.
--
-- What changes and why:
--   * v_transactions: 027's body (028 and 029 do not redefine it), same columns, same order, plus
--     subscription_link_id and subscription_link_source (028) appended at the end. create or replace
--     only allows appending, so dependent views (v_spending, v_monthly_summary, v_monthly_totals,
--     v_month_rates, v_monthly_regret, v_merchants, v_accounts) keep their frozen column lists and are
--     not recreated; they read category_id, so they all follow the new precedence.
--   * Category precedence: category_override, then the kind case (atm stays cash, transfers, salary,
--     card repayment), then the linked subscription's category (subscription_links.category_id, 028),
--     then the merchant's, then 'uncategorised'. The link is joined by the stored
--     transactions.subscription_link_id, never by amount. A link without a category falls back to the
--     merchant's, so nothing changes until the owner sets one.
--   * Effects: category tags (category_tags) of the subscription's category apply to linked rows,
--     because the tag branch reads the computed category. v_monthly_totals.subscriptions_egp still
--     counts only the categories 'subscriptions' and 'dev_tools': a link with another category moves
--     its rows out of that total.
--   * security_invoker stays on: the owner reads subscription_links through its owner RLS policy (021).
-- Grants: unchanged (select to authenticated, restated as in 027). Manual steps: none.

-- ---------- v_transactions: 027's body, plus the linked subscription's category ----------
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
       coalesce(g.tag_ids, '{}')           as tag_ids,            -- hand-added, category, range and account
       coalesce(g.inherited_tag_ids, '{}') as inherited_tag_ids,  -- category, range and account, minus hand-added
       t.worth_it,                                                -- 013: null = not rated
       (t.source = 'sms' and t.bank_values <> '{}'::jsonb) as edited,  -- 020: kind, account, rate or description
       t.bank_values,                                             -- 020: the bank's first values
       t.subscription_link_id,                                    -- 030 (028): null = not a subscription
       t.subscription_link_source                                 -- 030 (028): auto, manual or claude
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
