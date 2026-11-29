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
