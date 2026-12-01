-- 027: Accounts tab data. Account tags inherited by every transaction of the account, v_accounts, and
-- the owner may rename an account (accounts.label).
-- NOT APPLIED by the task that wrote it (259). Task 261 applies it, after 026 and review 260, with the
-- owner's go-ahead.
--
-- What changes and why:
--   * account_tags(account_id, tag_id): a tag on an account shows on every old and new transaction of
--     that account. Nothing is copied onto transactions; v_transactions computes it, as category_tags
--     (005) and tag_ranges (015) do. Deleting an account or a tag deletes its rows (on delete cascade).
--     The owner may select, insert and delete (no update: untag and tag again). An insert needs an
--     enabled tag, as for transaction_tags, category_tags and tag_ranges.
--   * v_transactions: 020's body (021..026 do not redefine it), same columns, same order. The tag union
--     gains a fourth branch: account_tags where account_id = t.account_id. Account tags are not
--     hand-added, so they count as inherited, exactly like the category branch (no disabled-tag filter
--     there either; a disabled tag stays on rows that already carry it). A hand-added tag that is also
--     an account tag stays hand-added (the not exists below). array_agg(distinct ...) removes
--     duplicates across the four sources. Columns are unchanged, so dependent views (v_spending,
--     v_monthly_summary, v_monthly_totals, v_month_rates, v_monthly_regret, v_merchants) keep their
--     frozen column lists and are not recreated.
--   * v_accounts: one row per account, including accounts with no visible transaction (left join):
--     id, bank, type, label, tag_ids (text[], '{}' when none), tx_count (visible rows in v_transactions,
--     so hidden rows are out), spent_egp (sum(spend_amount), 0 when none; a pending foreign row adds
--     nothing), last_seen (Cairo date of the newest visible row, null when none). security_invoker, so
--     the owner RLS of accounts (003), account_tags and transactions applies to the caller.
--   * Rename: update (label) on accounts for the owner. Check accounts_label: null, or 1..60 characters,
--     not blank, no control characters. Plain add constraint, so it validates existing rows: labels had
--     no grant before this migration and ingest() never writes one, so every live label is null (if one
--     fails, the migration fails and changes nothing).
--
-- Grants: account_tags: revoke all from anon, authenticated; select, delete and insert (account_id,
--   tag_id) to authenticated. accounts: update (label) to authenticated (003's select is kept; id, bank,
--   type stay read-only). v_accounts: select to authenticated only. Every policy uses is_owner().
--   Nothing granted to anon or public. ingest() is not changed.
--
-- Cost (explain-level): the account branch is one lookup per transaction row in the lateral join, on the
-- account_tags primary key (account_id, tag_id), whose leading column is account_id. No change to the
-- hand-added, category or range branches.
-- Manual steps: none.

-- ---------- account_tags ----------
create table public.account_tags (
  account_id text not null references public.accounts(id) on delete cascade,
  tag_id     text not null references public.tags(id) on delete cascade,
  primary key (account_id, tag_id)
);
create index on public.account_tags (tag_id);  -- the FK cascade from tags
alter table public.account_tags enable row level security;

revoke all on public.account_tags from anon, authenticated;
grant select, delete on public.account_tags to authenticated;
grant insert (account_id, tag_id) on public.account_tags to authenticated;

create policy owner_select on public.account_tags for select to authenticated
  using ((select public.is_owner()));
create policy owner_insert on public.account_tags for insert to authenticated
  with check ((select public.is_owner())
              and exists (select 1 from public.tags g where g.id = tag_id and not g.disabled));
create policy owner_delete on public.account_tags for delete to authenticated
  using ((select public.is_owner()));

-- ---------- rename: accounts.label ----------
alter table public.accounts add constraint accounts_label
  check (label is null or (btrim(label) <> '' and char_length(label) <= 60 and label !~ '[[:cntrl:]]'));
grant update (label) on public.accounts to authenticated;
create policy owner_update on public.accounts for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- ---------- v_transactions: 020's body, plus tags from account_tags ----------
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
    union all
    select ag.tag_id, false from public.account_tags ag  -- 027
    where ag.account_id = t.account_id
      and not exists (select 1 from public.transaction_tags h where h.transaction_id = t.id and h.tag_id = ag.tag_id)
  ) x) g
where not t.hidden;  -- 020
grant select on public.v_transactions to authenticated;

-- ---------- v_accounts: one row per account, with its tags and visible totals ----------
create view public.v_accounts with (security_invoker = true) as
select a.id, a.bank, a.type, a.label,
       coalesce((select array_agg(ag.tag_id order by ag.tag_id) from public.account_tags ag
                 where ag.account_id = a.id), '{}') as tag_ids,
       count(t.id) as tx_count,
       coalesce(sum(t.spend_amount), 0) as spent_egp,
       (max(t.occurred_at) at time zone 'Africa/Cairo')::date as last_seen
from public.accounts a
left join public.v_transactions t on t.account_id = a.id
group by a.id;
revoke all on public.v_accounts from public, anon;
grant select on public.v_accounts to authenticated;
