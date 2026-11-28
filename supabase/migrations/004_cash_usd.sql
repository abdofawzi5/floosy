-- Cash expenses, ATM out of spending, USD in EGP.
--
-- What changes and why:
--   * Cash you spend is now recorded by hand as a transactions row (source 'manual',
--     kind 'cash_expense'). It counts as spending.
--   * An ATM withdrawal only moves money into your wallet, so it no longer counts as
--     spending. It is reported on its own as cash_withdrawn_egp.
--   * A foreign-currency row (USD or any other non-EGP code) can carry a rate (EGP per 1 unit)
--     and its source. amount_egp is computed from it. A foreign row with no rate yet is "pending"
--     and stays out of every total. That covers flow rows too (ATM, transfers, salary, card
--     repayments): once rated they count in their flow total through amount_egp.
--   * Bank (SMS) rows stay read-only except category, note and the rate. Column grants are
--     table-wide, so a trigger enforces that.
--   * Views are rebuilt so every spending total is in EGP across both currencies.
-- ingest() and merchant_categories() are not changed: new columns have defaults that fit
-- what ingest() already inserts.

-- ---------- transactions: new columns ----------
alter table transactions
  add column source text not null default 'sms' check (source in ('sms','manual')),
  add column description text check (char_length(description) <= 200), -- manual "where / what"; null for SMS rows
  add column fx_rate numeric(18,8) check (fx_rate > 0),          -- EGP per 1 unit of the row's currency
  add column fx_source text check (fx_source in ('api','manual'));

-- Separate statement: the generated column reads columns added above.
alter table transactions
  add column amount_egp numeric(14,2) generated always as (
    case when currency = 'EGP' then amount
         when fx_rate is not null then round(amount * fx_rate, 2) end) stored;  -- null = rate pending

alter table transactions
  add constraint transactions_fx_pair check ((fx_rate is null) = (fx_source is null)),
  add constraint transactions_fx_foreign_only check (currency <> 'EGP' or fx_rate is null);

alter table transactions drop constraint transactions_kind_check;
alter table transactions add constraint transactions_kind_check
  check (kind in ('charge','refund','declined','atm','xfer_out','xfer_in','salary','card_payment','cash_expense'));

alter table transactions
  add constraint transactions_manual_shape check (
    source = 'sms' or (kind = 'cash_expense' and currency = 'EGP' and amount > 0 and bank = 'cash'
                       and account_id is null and merchant_id is null and category_override is not null
                       and btrim(coalesce(description, '')) <> '')),
  add constraint transactions_cash_expense_manual check (kind <> 'cash_expense' or source = 'manual');

-- ingest() always sends its own id; manual rows get a generated one.
alter table transactions alter column id set default 'manual:' || gen_random_uuid();

-- Manual rows have no SMS: move the raw_sms link from id to a column that is null for them.
alter table transactions drop constraint transactions_id_fkey;
alter table transactions
  add column sms_id text generated always as (case when source = 'sms' then id end) stored
  references raw_sms(id);

-- ---------- guard: bank amounts stay read-only, manual dates not in the future ----------
create or replace function public.transactions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.source = 'sms' then
    if (new.occurred_at, new.bank, new.account_id, new.kind, new.currency, new.amount,
        new.merchant_id, new.source, new.description)
       is distinct from
       (old.occurred_at, old.bank, old.account_id, old.kind, old.currency, old.amount,
        old.merchant_id, old.source, old.description) then
      raise exception 'bank transactions are read-only except category, note and rate';
    end if;
  elsif old.source = 'manual' then
    if (new.occurred_at at time zone 'Africa/Cairo')::date > (now() at time zone 'Africa/Cairo')::date then
      raise exception 'a cash expense cannot be dated in the future';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.transactions_guard() from public, anon, authenticated;
create trigger transactions_guard before update on transactions
  for each row execute function public.transactions_guard();

-- ---------- grants (on top of 003's) ----------
grant insert (source, bank, kind, currency, occurred_at, amount, description, category_override, note)
  on transactions to authenticated;
grant update (occurred_at, amount, description, fx_rate, fx_source) on transactions to authenticated;
grant delete on transactions to authenticated;

-- ---------- policies (owner only; 003's owner_update is kept) ----------
create policy owner_insert_manual on transactions for insert to authenticated
  with check ((select public.is_owner())
              and source = 'manual' and kind = 'cash_expense' and currency = 'EGP' and bank = 'cash'
              and (occurred_at at time zone 'Africa/Cairo')::date <= (now() at time zone 'Africa/Cairo')::date
              and exists (select 1 from public.categories c
                          where c.id = category_override and c.type in ('expense','installment')));
-- Restrictive, so it is ANDed with 003's owner_update: a cash expense must keep a spending category,
-- or it would silently drop out of v_spending.
create policy manual_spending_category on transactions as restrictive for update to authenticated
  using (true)
  with check (source <> 'manual'
              or exists (select 1 from public.categories c
                         where c.id = category_override and c.type in ('expense','installment')));
create policy owner_delete_manual on transactions for delete to authenticated
  using ((select public.is_owner()) and source = 'manual');

-- ---------- views (dependents first; v_review is untouched) ----------
drop view v_monthly_totals;
drop view v_monthly_summary;
drop view v_spending;
drop view v_transactions;

create view v_transactions with (security_invoker = true) as
select t.*,
       coalesce(t.category_override,
                case t.kind when 'atm' then 'cash' when 'xfer_out' then 'transfer_out'
                            when 'xfer_in' then 'transfer_in' when 'salary' then 'salary'
                            when 'card_payment' then 'card_repayment' end,
                m.category_id, 'uncategorised') as category_id,
       to_char(t.occurred_at at time zone 'Africa/Cairo', 'YYYY-MM') as month,
       -- EGP. ATM and the rest are 0; a pending foreign row gives null.
       case when t.kind in ('charge','cash_expense') then t.amount_egp
            when t.kind = 'refund' then -t.amount_egp else 0 end as spend_amount,
       (t.currency <> 'EGP' and t.amount_egp is null and t.kind <> 'declined') as rate_pending  -- spending and flow rows
from transactions t left join merchants m on m.id = t.merchant_id;

create view v_spending with (security_invoker = true) as
select v.*, c.name as category_name, c.type as category_type
from v_transactions v join categories c on c.id = v.category_id
where v.spend_amount <> 0 and c.type in ('expense','installment');

create view v_monthly_summary with (security_invoker = true) as
select month, category_id, category_name,
       sum(spend_amount)                                  as spent_egp,
       sum(spend_amount) filter (where currency <> 'EGP') as foreign_net_egp,  -- charges minus refunds
       count(*) filter (where kind <> 'refund')           as tx_count
from v_spending group by month, category_id, category_name;

-- spent_egp = card_egp + foreign_egp + cash_spent_egp - refunds_egp (each coalesced to 0).
-- Every *_egp column is in EGP. Raw amounts are only summed within one currency.
-- foreign_egp here is foreign charges only; v_monthly_summary.foreign_net_egp also nets refunds.
-- Flow totals sum amount_egp: EGP rows plus rated foreign rows. Pending ones (null) are left out
-- and counted in foreign_pending_count / foreign_pending instead.
create view v_monthly_totals with (security_invoker = true) as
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
  from v_spending group by month),
f as (
  select month,
         sum(amount_egp) filter (where kind='atm') cash_withdrawn_egp,
         sum(amount_egp) filter (where kind='xfer_out') transfers_out_egp,
         sum(amount_egp) filter (where kind='xfer_in') transfers_in_egp,
         sum(amount_egp) filter (where kind='salary') salary_egp,
         sum(amount_egp) filter (where kind='card_payment') card_repayments_egp,
         count(*)    filter (where rate_pending) foreign_pending_count
  from v_transactions group by month),
-- Pending amounts per currency, e.g. {"USD": 12.50, "EUR": 3.00}; never added across currencies.
p as (
  select month, jsonb_object_agg(currency, amt) foreign_pending
  from (select month, currency::text currency, sum(amount) amt from v_transactions
        where rate_pending group by month, currency) x
  group by month)
select coalesce(s.month, f.month) as month,
       s.spent_egp, s.card_egp, s.foreign_egp, s.foreign_count, s.cash_spent_egp, s.refunds_egp,
       s.subscriptions_egp, s.installments_egp, s.tx_count,
       f.cash_withdrawn_egp, f.transfers_out_egp, f.transfers_in_egp, f.salary_egp, f.card_repayments_egp,
       f.foreign_pending_count, p.foreign_pending
from s full join f on f.month = s.month
left join p on p.month = coalesce(s.month, f.month);

grant select on v_transactions, v_spending, v_monthly_summary, v_monthly_totals to authenticated;
