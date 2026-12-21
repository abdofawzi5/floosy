-- 037: any effective tag makes an outgoing transfer spending; the owner can remove one inherited tag from
-- one transaction (task 459).
-- NOT APPLIED by the task that wrote it (459). The main session applies it with Supabase MCP apply_migration.
--
-- What changes and why:
--   * transaction_tag_exclusions(transaction_id, tag_id, created_at), primary key (transaction_id, tag_id).
--     A row hides one inherited tag (category, range or account) on one transaction. It never hides a
--     hand-added tag (removing a hand tag is deleting its transaction_tags row). Deleting the transaction
--     deletes its rows (on delete cascade). No "tag not disabled" check on insert: removing a disabled
--     inherited tag must work. A row whose tag is no longer inherited (category changed, range ended)
--     stays in the table but has no effect and does not show.
--   * Rule (032's, widened; only here, the web and MCP read the result): an xfer_out row is spending when
--     (a) category_override is set and is not 'transfer_out', or (b) it has at least one effective tag:
--     hand-added, category, range or account, after exclusions. charge, refund and cash_expense unchanged.
--   * v_transactions: 034's body, same columns, same order, plus excluded_tag_ids appended last
--     (excluded tags that would otherwise be inherited right now; sorted, distinct, '{}' when none).
--     The inherited branches carry an `excluded` flag; tag_ids and inherited_tag_ids drop excluded rows.
--     The sp lateral moves after the tag lateral g so is_spend reads the effective g.tag_ids.
--     security_invoker kept. Dependent views (v_spending, v_monthly_totals, v_monthly_summary,
--     v_month_rates, v_monthly_regret, v_merchants, v_accounts) name their columns or had v.* expanded
--     at creation, so an appended column does not change them; their totals follow is_spend/spend_amount.
--   * Grants: transaction_tag_exclusions: select, delete and insert (transaction_id, tag_id) to
--     authenticated, as transaction_tags (005). Nothing for anon. RLS on; owner_select, owner_insert,
--     owner_delete, each (select public.is_owner()). select on v_transactions restated.
--   * Lock: trigger transaction_tag_exclusions_reviewed_lock (before insert or delete) reuses 034's
--     public.transaction_tags_reviewed_lock() (it only reads transaction_id). Same error: P0001,
--     'transaction is reviewed: mark it not reviewed first', hint 'transaction_reviewed'.
--
-- Not changed: ingest(), transactions_guard, the 034 lock function bodies, transaction_tags and its
--   policies, every other view body.
-- Known limits:
--   * Deleting a manual row and pressing Undo re-creates its hand tags but not its exclusions.
--   * A range tag, a tag on the 'transfer_out' category or a tag on an account now makes every matching
--     outgoing transfer spending (owner decision: inherited tags count).
-- Manual steps: none.

-- ---------- table ----------
create table public.transaction_tag_exclusions (
  transaction_id text not null references public.transactions(id) on delete cascade,
  tag_id         text not null references public.tags(id),
  created_at     timestamptz not null default now(),
  primary key (transaction_id, tag_id)
);
alter table public.transaction_tag_exclusions enable row level security;

revoke all on public.transaction_tag_exclusions from anon, authenticated;
grant select, delete on public.transaction_tag_exclusions to authenticated;
grant insert (transaction_id, tag_id) on public.transaction_tag_exclusions to authenticated;

create policy owner_select on public.transaction_tag_exclusions for select to authenticated
  using ((select public.is_owner()));
create policy owner_insert on public.transaction_tag_exclusions for insert to authenticated
  with check ((select public.is_owner()));
create policy owner_delete on public.transaction_tag_exclusions for delete to authenticated
  using ((select public.is_owner()));

create trigger transaction_tag_exclusions_reviewed_lock before insert or delete on public.transaction_tag_exclusions
  for each row execute function public.transaction_tags_reviewed_lock();

-- ---------- v_transactions: 034 body, exclusions, wider is_spend, plus excluded_tag_ids ----------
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
       coalesce(g.tag_ids, '{}')           as tag_ids,            -- hand-added, category, range and account, minus excluded
       coalesce(g.inherited_tag_ids, '{}') as inherited_tag_ids,  -- category, range and account, minus hand-added and excluded
       t.worth_it,                                                -- 013: null = not rated
       (t.source = 'sms' and t.bank_values <> '{}'::jsonb) as edited,  -- 020: kind, account, rate or description
       t.bank_values,                                             -- 020: the bank's first values
       t.subscription_link_id,                                    -- 030 (028): null = not a subscription
       t.subscription_link_source,                                -- 030 (028): auto, manual or claude
       sp.is_spend,                                               -- 032: counts in spend_amount
       t.reviewed,                                                -- 034: locked until unmarked
       coalesce(g.excluded_tag_ids, '{}')  as excluded_tag_ids    -- 037: inherited now, removed by the owner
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
  select array_agg(distinct x.tag_id order by x.tag_id) filter (where not x.excluded) as tag_ids,
         array_agg(distinct x.tag_id order by x.tag_id) filter (where not x.hand and not x.excluded) as inherited_tag_ids,
         array_agg(distinct x.tag_id order by x.tag_id) filter (where x.excluded) as excluded_tag_ids
  from (
    select y.tag_id, y.hand,
           -- 037: only an inherited tag can be excluded; hand rows are never excluded
           (not y.hand and exists (select 1 from public.transaction_tag_exclusions e
                                   where e.transaction_id = t.id and e.tag_id = y.tag_id)) as excluded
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
    ) y
  ) x) g
cross join lateral (
  -- 032, widened by 037: the one place the rule lives. g.tag_ids is null when no effective tag.
  select t.kind in ('charge','refund','cash_expense')
         or (t.kind = 'xfer_out'
             and (coalesce(t.category_override, 'transfer_out') <> 'transfer_out'
                  or g.tag_ids is not null)) as is_spend) sp
where not t.hidden;  -- 020
grant select on public.v_transactions to authenticated;
