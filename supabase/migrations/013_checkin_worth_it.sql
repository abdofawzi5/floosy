-- 013: the "worth it?" rating on transactions, weekly check-ins, and a monthly regret view.
-- NOT APPLIED by the task that wrote it (114). Applied after 011 and 012.
--
-- What changes and why:
--   * transactions.worth_it boolean, null default (null = not rated, true = worth it, false = regret).
--     The owner may update it (column grant); 003's owner_update policy already covers every column.
--   * transactions_guard is 011's body with one change: the read-only branch now applies to every
--     non-manual row (old.source <> 'manual' instead of = 'sms'), so a later source such as bank
--     statements is read-only by default. Today source is only 'sms' or 'manual', so behaviour is
--     identical. worth_it is not in the frozen column list, so SMS rows stay read-only except
--     category, note, rate and worth_it. The trigger itself is kept (only the function is replaced).
--   * checkins: one row per check-in week. week_start is a Cairo-local date and must be a Saturday
--     (the week runs Saturday to Friday, Cairo). done_at null = started, not finished. reviewed and
--     changed are counts (>= 0, changed <= reviewed). The owner may select, insert and update; no
--     delete. An insert cannot be for a future week (Cairo).
--   * v_transactions: same columns, same order, plus worth_it at the end. Postgres expanded t.* when
--     the view was created, so t.* would put worth_it in the middle and create or replace would fail;
--     the transaction columns are therefore listed by name. Dependent views (v_spending,
--     v_monthly_summary, v_monthly_totals, v_month_rates) keep their columns and are not recreated.
--   * v_monthly_regret (security_invoker): per Cairo month and category, the EGP sum and count of
--     charge and cash_expense rows rated worth_it = false. A foreign row still waiting for a rate
--     counts in tx_count but adds nothing to regret_egp.
--   * Nothing granted to anon. ingest() is not changed.
-- Manual steps: none.

-- ---------- transactions.worth_it ----------
alter table public.transactions add column worth_it boolean;
grant update (worth_it) on public.transactions to authenticated;

-- ---------- guard: 011's body; read-only branch for every non-manual row ----------
create or replace function public.transactions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.source <> 'manual' then
    if (new.occurred_at, new.bank, new.account_id, new.kind, new.currency, new.amount,
        new.merchant_id, new.source, new.description)
       is distinct from
       (old.occurred_at, old.bank, old.account_id, old.kind, old.currency, old.amount,
        old.merchant_id, old.source, old.description) then
      raise exception 'bank transactions are read-only except category, note, rate and worth it';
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

-- ---------- checkins ----------
create table public.checkins (
  week_start date primary key check (extract(isodow from week_start) = 6),  -- Saturday, Cairo date
  done_at    timestamptz,
  reviewed   int not null default 0 check (reviewed >= 0),
  changed    int not null default 0 check (changed >= 0),
  check (changed <= reviewed)
);
alter table public.checkins enable row level security;

revoke all on public.checkins from anon, authenticated;
grant select on public.checkins to authenticated;
grant insert (week_start, done_at, reviewed, changed) on public.checkins to authenticated;
grant update (done_at, reviewed, changed) on public.checkins to authenticated;

create policy owner_select on public.checkins for select to authenticated
  using ((select public.is_owner()));
create policy owner_insert on public.checkins for insert to authenticated
  with check ((select public.is_owner())
              and week_start <= (now() at time zone 'Africa/Cairo')::date);
create policy owner_update on public.checkins for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- ---------- v_transactions: 005's body, worth_it appended ----------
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
       coalesce(g.tag_ids, '{}')           as tag_ids,            -- hand-added plus inherited
       coalesce(g.inherited_tag_ids, '{}') as inherited_tag_ids,  -- from the category, minus hand-added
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
  ) x) g;
grant select on public.v_transactions to authenticated;

-- ---------- v_monthly_regret ----------
create view public.v_monthly_regret with (security_invoker = true) as
select v.month, v.category_id,
       coalesce(sum(v.amount_egp), 0) as regret_egp,
       count(*)                       as tx_count
from public.v_transactions v
where v.worth_it = false and v.kind in ('charge','cash_expense')
group by v.month, v.category_id;
grant select on public.v_monthly_regret to authenticated;

-- Self-check (run by hand after applying; all must return true):
--   select extract(isodow from date '2026-01-03') = 6;                     -- a made-up Saturday
--   select not exists (select 1 from information_schema.role_table_grants
--                      where grantee = 'anon' and table_name in ('checkins','v_monthly_regret'));
--   select (select attname from pg_attribute where attrelid = 'public.v_transactions'::regclass
--           and attnum > 0 order by attnum desc limit 1) = 'worth_it';
