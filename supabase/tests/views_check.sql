-- View arithmetic check for migrations 004..010, 032 and 037 (cash/USD, categories/tags, settings/fx_rates,
-- FX sync RPCs, fail-closed token, custom colours/icons, merchant names/logos). Task 019.
-- Runs in the Supabase SQL editor as the table owner, inside ONE transaction, and never saves anything:
-- the final DO block always raises the report (which aborts the transaction) and `rollback;` follows.
-- Only made-up data: ids start with ZZTEST / zztest / zz_test, dated in the year 2000 (months 2000-01..2000-07).
-- Every check selects only those months or ids, so the report shows test values only.
-- The real ingest_token row in private.config is overwritten inside the transaction and restored by rollback;
-- it is never selected or printed.
--
-- Migrations 003..010 are embedded below (copied from rls_check.sql, verbatim from the migration files)
-- and each runs only if it is not live yet.

begin;

select set_config('views_check.applied', 'migrations:', true);  -- which ones ran embedded vs live

-- ---------- 1. migration 003 ----------
-- Keep in sync by hand. Skipped when 003 is already live (is_owner() exists), so the script
-- tests the applied state after apply_migration.
do $mig$
begin
  if to_regprocedure('public.is_owner()') is not null then
    raise notice 'migration 003: already applied, testing live state';
    perform set_config('views_check.applied', current_setting('views_check.applied') || ' 003:live', true);
    return;
  end if;
  raise notice 'migration 003: not live, applying inside this transaction';
  execute $sql03$
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    auth.uid()::text = (select value from private.config where key = 'owner_uid'),
    false);
$$;
revoke all on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated;

revoke all on all tables in schema public from anon, authenticated;   -- tables and views
revoke all on all sequences in schema public from anon, authenticated;
-- Future objects: later migrations must grant explicitly.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;
alter default privileges for role postgres revoke execute on functions from public;  -- PUBLIC's execute is a global default; a per-schema revoke cannot remove it

grant select on categories, rules, accounts, merchants, raw_sms, transactions, subscriptions
  to authenticated;
grant select on v_transactions, v_spending, v_monthly_summary, v_monthly_totals, v_review
  to authenticated;

grant update (category_id) on merchants to authenticated;
grant update (category_override, note) on transactions to authenticated;
grant insert (priority, pattern, category_id, note) on rules to authenticated;

create policy owner_select on categories    for select to authenticated using ((select public.is_owner()));
create policy owner_select on rules         for select to authenticated using ((select public.is_owner()));
create policy owner_select on accounts      for select to authenticated using ((select public.is_owner()));
create policy owner_select on merchants     for select to authenticated using ((select public.is_owner()));
create policy owner_select on raw_sms       for select to authenticated using ((select public.is_owner()));
create policy owner_select on transactions  for select to authenticated using ((select public.is_owner()));
create policy owner_select on subscriptions for select to authenticated using ((select public.is_owner()));

create policy owner_update on merchants for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_update on transactions for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

create policy owner_insert on rules for insert to authenticated
  with check ((select public.is_owner()));

alter function rules_changed() security definer;
revoke all on function rules_changed() from public, anon, authenticated;
revoke execute on function merchants_categorise() from public, anon, authenticated;
$sql03$;
  perform set_config('views_check.applied', current_setting('views_check.applied') || ' 003:embedded', true);
end $mig$;

-- ---------- 1b. migrations 004..010 ----------
-- Full copies of supabase/migrations/00N_*.sql (file text verbatim, comments included). Keep in sync by
-- hand. Each one is skipped when it is already live, so the same script tests the state after task 021.
do $mig$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'transactions' and column_name = 'source') then
    raise notice 'migration 004: already applied, testing live state';
    perform set_config('views_check.applied', current_setting('views_check.applied') || ' 004:live', true);
    return;
  end if;
  raise notice 'migration 004: not live, applying inside this transaction';
  execute $sql04$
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
$sql04$;
  perform set_config('views_check.applied', current_setting('views_check.applied') || ' 004:embedded', true);
end $mig$;

do $mig$
begin
  if to_regclass('public.tags') is not null then
    raise notice 'migration 005: already applied, testing live state';
    perform set_config('views_check.applied', current_setting('views_check.applied') || ' 005:live', true);
    return;
  end if;
  raise notice 'migration 005: not live, applying inside this transaction';
  execute $sql05$
-- Categories the owner can edit (EN/AR name, icon, colour, budget, disabled), tags,
-- hand-added tags on transactions, and tags on categories with past/future rules.
--
-- What changes and why:
--   * categories: `name` stays the English name, because ingest()'s seed path and v_spending use it.
--     New columns have defaults or are nullable, so ingest()'s seed insert (id, name, type) still works.
--   * The owner can add expense categories and edit expense/installment ones. System categories
--     (uncategorised, cash, transfers, income) stay fixed. Nothing can be deleted: no delete grant
--     or policy on categories or tags.
--   * A transaction inherits the tags of its current category for the dates they apply to.
--     Nothing is copied onto transactions, so recategorising a transaction moves its inherited tags.
-- ingest() and merchant_categories() are not changed.

-- ---------- categories: new columns ----------
alter table categories
  add column name_ar  text,                                 -- null = the app shows `name`; policies reject blank
  add column icon     text not null default 'card' check (icon in (
    'utensils','cart','car','zap','heart','bag','sub','terminal',
    'calendar','gift','home','plane','book','coffee','phone','card')),
  add column color    smallint check (color between 0 and 9), -- index into --pal-1..10; null = grey (system)
  add column disabled boolean not null default false,
  add constraint categories_budget_positive check (monthly_budget_egp is null or monthly_budget_egp > 0);

alter table categories alter column type set default 'expense';
alter table categories alter column id   set default gen_random_uuid()::text;

-- Seed ids from mac-sync/sync.py only; no real rows are read. Non-expense types keep colour null.
update categories c set name_ar = v.name_ar, icon = v.icon, color = v.color
from (values
  ('subscriptions',  'اشتراكات وتطبيقات',           'sub',      0),
  ('dev_tools',      'أدوات برمجة وذكاء اصطناعي',   'terminal', 2),
  ('transport',      'مواصلات',                     'car',      9),
  ('fuel',           'وقود',                        'car',      0),
  ('bills',          'فواتير واتصالات',             'zap',      4),
  ('fawry',          'مدفوعات فوري (متنوعة)',        'card',     1),
  ('installments',   'أقساط وتقسيط',                'calendar', 5),
  ('food',           'مطاعم وتوصيل طعام',            'utensils', 8),
  ('groceries',      'بقالة وسوبرماركت',             'cart',     1),
  ('shopping',       'تسوق',                        'bag',      3),
  ('health',         'صحة وصيدلية',                 'heart',    6),
  ('travel',         'سفر وفنادق',                  'plane',    2),
  ('entertainment',  'ترفيه وخروجات',               'coffee',   3),
  ('government',     'مصالح حكومية ورسوم',          'book',     4),
  ('education',      'تعليم',                       'book',     5),
  ('home',           'المنزل والعائلة',              'home',     6),
  ('personal_care',  'عناية شخصية',                 'heart',    7),
  ('gifts',          'هدايا وتبرعات',               'gift',     7),
  ('uncategorised',  'بدون تصنيف',                  'card',     null),
  ('cash',           'سحب نقدي',                    'card',     null),
  ('transfer_out',   'تحويلات صادرة',               'card',     null),
  ('transfer_in',    'تحويلات واردة',               'card',     null),
  ('salary',         'الراتب',                      'card',     null),
  ('card_repayment', 'سداد بطاقة الائتمان',          'card',     null)
) as v(id, name_ar, icon, color)
where c.id = v.id;

-- ---------- tags ----------
create table tags (
  id         text primary key default gen_random_uuid()::text,
  name       text not null check (btrim(name) <> '' and char_length(name) <= 40),
  name_ar    text not null check (btrim(name_ar) <> '' and char_length(name_ar) <= 40),
  color      smallint not null check (color between 0 and 9),
  disabled   boolean not null default false,
  created_at timestamptz not null default now()
);

-- Tags added by hand, many per transaction. Deleting a row is untagging, not deleting a tag.
create table transaction_tags (
  transaction_id text not null references transactions(id) on delete cascade,
  tag_id         text not null references tags(id),
  created_at     timestamptz not null default now(),
  primary key (transaction_id, tag_id)
);

-- Tags on a category. since/until are Cairo dates; null since = all past, null until = open.
create table category_tags (
  id          bigint generated always as identity primary key,
  category_id text not null references categories(id),
  tag_id      text not null references tags(id),
  since       date,
  until       date,
  check (since is null or until is null or since <= until)
);
create index on category_tags (category_id);

alter table tags             enable row level security;
alter table transaction_tags enable row level security;
alter table category_tags    enable row level security;

-- ---------- grants (003 revoked everything by default; nothing for anon) ----------
grant insert (name, name_ar, icon, color, monthly_budget_egp) on categories to authenticated;
grant update (name, name_ar, icon, color, disabled, monthly_budget_egp) on categories to authenticated;

grant select on tags to authenticated;
grant insert (name, name_ar, color) on tags to authenticated;
grant update (name, name_ar, color, disabled) on tags to authenticated;

grant select, delete on transaction_tags to authenticated;
grant insert (transaction_id, tag_id) on transaction_tags to authenticated;

grant select, delete on category_tags to authenticated;
grant insert (category_id, tag_id, since, until) on category_tags to authenticated;
grant update (until) on category_tags to authenticated;

-- ---------- policies (owner only; 003's owner_select on categories is kept) ----------
create policy owner_insert on categories for insert to authenticated
  with check ((select public.is_owner()) and type = 'expense' and color is not null
              and btrim(coalesce(name, ''))    <> '' and char_length(name)    <= 40
              and (name_ar is null or (btrim(name_ar) <> '' and char_length(name_ar) <= 40)));
create policy owner_update on categories for update to authenticated
  using ((select public.is_owner()) and type in ('expense','installment') and id <> 'uncategorised')
  with check ((select public.is_owner()) and type in ('expense','installment') and id <> 'uncategorised'
              and btrim(coalesce(name, ''))    <> '' and char_length(name)    <= 40
              and (name_ar is null or (btrim(name_ar) <> '' and char_length(name_ar) <= 40)));

create policy owner_select on tags for select to authenticated using ((select public.is_owner()));
create policy owner_insert on tags for insert to authenticated with check ((select public.is_owner()));
create policy owner_update on tags for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

create policy owner_select on transaction_tags for select to authenticated using ((select public.is_owner()));
create policy owner_insert on transaction_tags for insert to authenticated
  with check ((select public.is_owner())
              and exists (select 1 from public.tags g where g.id = tag_id and not g.disabled));
create policy owner_delete on transaction_tags for delete to authenticated using ((select public.is_owner()));

create policy owner_select on category_tags for select to authenticated using ((select public.is_owner()));
create policy owner_insert on category_tags for insert to authenticated
  with check ((select public.is_owner())
              and exists (select 1 from public.tags g where g.id = tag_id and not g.disabled));
create policy owner_update on category_tags for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_delete on category_tags for delete to authenticated using ((select public.is_owner()));

-- ---------- tag a category: past and future, or only future ----------
-- Security invoker, so the caller's grants and RLS apply to every statement.
create or replace function public.set_category_tag(p_category text, p_tag text, p_add boolean, p_past boolean)
returns void
language plpgsql security invoker set search_path = '' as $$
declare v_today date := (now() at time zone 'Africa/Cairo')::date;
begin
  if p_add is null or p_past is null then
    raise exception 'p_add and p_past are required';
  end if;
  if p_add and exists (select 1 from public.tags g where g.id = p_tag and g.disabled) then
    raise exception 'tag is disabled';
  end if;

  if p_past then
    delete from public.category_tags where category_id = p_category and tag_id = p_tag;
    if p_add then
      insert into public.category_tags (category_id, tag_id, since, until) values (p_category, p_tag, null, null);
    end if;
  elsif p_add then
    if not exists (select 1 from public.category_tags
                   where category_id = p_category and tag_id = p_tag and until is null) then
      insert into public.category_tags (category_id, tag_id, since, until) values (p_category, p_tag, v_today, null);
    end if;
  else
    -- Delete first: a row with since > today would otherwise get until < since and fail the check.
    delete from public.category_tags
      where category_id = p_category and tag_id = p_tag and since >= v_today;
    update public.category_tags set until = v_today
      where category_id = p_category and tag_id = p_tag and until is null;
  end if;
end $$;
revoke all on function public.set_category_tag(text, text, boolean, boolean) from public, anon;
grant execute on function public.set_category_tag(text, text, boolean, boolean) to authenticated;

-- ---------- v_transactions: tag arrays at the end (existing columns unchanged, same order) ----------
create or replace view v_transactions with (security_invoker = true) as
select t.*,
       c.category_id,
       to_char(t.occurred_at at time zone 'Africa/Cairo', 'YYYY-MM') as month,
       -- EGP. ATM and the rest are 0; a pending foreign row gives null.
       case when t.kind in ('charge','cash_expense') then t.amount_egp
            when t.kind = 'refund' then -t.amount_egp else 0 end as spend_amount,
       (t.currency <> 'EGP' and t.amount_egp is null and t.kind <> 'declined') as rate_pending,  -- spending and flow rows
       coalesce(g.tag_ids, '{}')           as tag_ids,            -- hand-added plus inherited
       coalesce(g.inherited_tag_ids, '{}') as inherited_tag_ids   -- from the category, minus hand-added
from transactions t
left join merchants m on m.id = t.merchant_id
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
    select tt.tag_id, true as hand from transaction_tags tt where tt.transaction_id = t.id
    union all
    select ct.tag_id, false from category_tags ct
    where ct.category_id = c.category_id
      and (ct.since is null or (t.occurred_at at time zone 'Africa/Cairo')::date >= ct.since)
      and (ct.until is null or (t.occurred_at at time zone 'Africa/Cairo')::date <  ct.until)
      and not exists (select 1 from transaction_tags h where h.transaction_id = t.id and h.tag_id = ct.tag_id)
  ) x) g;
$sql05$;
  perform set_config('views_check.applied', current_setting('views_check.applied') || ' 005:embedded', true);
end $mig$;

do $mig$
begin
  if to_regclass('public.settings') is not null then
    raise notice 'migration 006: already applied, testing live state';
    perform set_config('views_check.applied', current_setting('views_check.applied') || ' 006:live', true);
    return;
  end if;
  raise notice 'migration 006: not live, applying inside this transaction';
  execute $sql06$
-- Default display currency (one-row settings) and monthly FX rates.
--   * settings: single row, owner can only change default_currency.
--   * fx_rates: EGP per 1 unit of a foreign currency, one row per currency and month.
--     Keyed by currency so rates for any foreign currency can be stored. Filled by the Mac
--     sync (source 'api'); a 'manual' row is never overwritten by it. No delete.
--   * v_month_rates: the USD rate to use for each month, and whether it is an estimate.
-- Conversion stays in the app: display = EGP value / egp_per_usd for that month.

create table settings (
  id boolean primary key default true check (id),
  default_currency text not null default 'EGP' check (default_currency in ('EGP','USD')),
  updated_at timestamptz not null default now()
);
insert into settings default values;

create table fx_rates (
  currency char(3) not null check (currency ~ '^[A-Z]{3}$' and currency <> 'EGP'),
  month date not null check (month = date_trunc('month', month)::date),
  egp_per_unit numeric(18,8) not null check (egp_per_unit > 0),
  source text not null check (source in ('api','manual')),
  updated_at timestamptz not null default now(),
  primary key (currency, month)
);

alter table settings enable row level security;
alter table fx_rates enable row level security;

grant select on settings, fx_rates to authenticated;
grant update (default_currency) on settings to authenticated;
grant insert (currency, month, egp_per_unit, source) on fx_rates to authenticated;
grant update (egp_per_unit, source) on fx_rates to authenticated;

create policy owner_select on settings for select to authenticated using ((select public.is_owner()));
create policy owner_update on settings for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_select on fx_rates for select to authenticated using ((select public.is_owner()));
create policy owner_insert on fx_rates for insert to authenticated with check ((select public.is_owner()));
create policy owner_update on fx_rates for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));

-- updated_at is not in the update grants, so a trigger keeps it current.
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
create trigger settings_touch before update on settings for each row execute function public.touch_updated_at();
create trigger fx_rates_touch before update on fx_rates for each row execute function public.touch_updated_at();

-- One row per month in v_monthly_totals. Own month's USD rate, else the latest earlier month's
-- (estimated = true), else nulls (cannot show that month in USD).
create view v_month_rates with (security_invoker = true) as
select m.month,
       r.egp_per_unit as egp_per_usd,
       to_char(r.month, 'YYYY-MM') as rate_month,
       to_char(r.month, 'YYYY-MM') <> m.month as estimated
from v_monthly_totals m
left join lateral (
  select f.month, f.egp_per_unit from fx_rates f
  where f.currency = 'USD' and to_char(f.month, 'YYYY-MM') <= m.month
  order by f.month desc limit 1) r on true;

grant select on v_month_rates to authenticated;
$sql06$;
  perform set_config('views_check.applied', current_setting('views_check.applied') || ' 006:embedded', true);
end $mig$;

do $mig$
begin
  if to_regprocedure('public.pending_fx_dates(text)') is not null then
    raise notice 'migration 007: already applied, testing live state';
    perform set_config('views_check.applied', current_setting('views_check.applied') || ' 007:live', true);
    return;
  end if;
  raise notice 'migration 007: not live, applying inside this transaction';
  execute $sql07$
-- 007: token-gated RPCs so the Mac sync can fill FX rates (EGP per 1 unit of a foreign currency).
--   * pending_fx_dates(token): (currency, day) pairs that still need a rate. Dates only.
--   * set_fx_rates(p): stores fetched rates on rows with no rate yet, and the month rate.
-- Works for any foreign currency, not only USD. A hand ('manual') rate always wins.
-- ingest() and merchant_categories() are not changed here.
-- Token check is fail-closed, same form as 008: empty/missing token, missing config row or a
-- mismatch all raise 'bad token'.

-- ---------- pending_fx_dates ----------
-- 1. Cairo dates of foreign rows without a rate: spending and flow rows (ATM, transfers, salary,
--    card repayments). Declined rows never count anywhere, so they are not fetched.
-- 2. USD month rate (used to show totals in USD): the last day of each month that has
--    transactions (today for the current month), unless that month has a manual row or an
--    api row already fetched on or after that day. So the current month refreshes daily and
--    a month whose rate was fetched mid-month is fetched again once it has ended.
-- Days before api_first_day are never listed: the rate API has no data for them, so those rows
-- stay pending (rate_pending) until the owner enters a rate by hand.
create function public.pending_fx_dates(token text) returns table (currency text, day date)
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Africa/Cairo')::date;
  api_first_day constant date := '2024-03-02';  -- first day the rate API has data (earlier days 404)
begin
  if coalesce(token, '') = ''
     or token is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  return query
  select q.currency, q.day from (
  select t.currency::text as currency, (t.occurred_at at time zone 'Africa/Cairo')::date as day
  from public.transactions t
  where t.currency <> 'EGP' and t.fx_rate is null and t.kind <> 'declined'
  union
  select 'USD', m.target
  from (select distinct mm.month,
               least((mm.month + interval '1 month - 1 day')::date, today) as target
        from (select date_trunc('month', t.occurred_at at time zone 'Africa/Cairo')::date as month
              from public.transactions t) mm) m
  where not exists (
    select 1 from public.fx_rates f
    where f.currency = 'USD' and f.month = m.month
      and (f.source = 'manual' or (f.updated_at at time zone 'Africa/Cairo')::date >= m.target))
  ) q
  where q.day >= api_first_day
  order by 1, 2;
end $$;
revoke all on function public.pending_fx_dates(text) from public, authenticated;
grant execute on function public.pending_fx_dates(text) to anon;

-- ---------- set_fx_rates ----------
-- p = {token, rates: [{currency: 'USD', day: 'YYYY-MM-DD', egp_per_unit: number}]}, at most 1,000.
-- The whole call is rejected if any item is bad; nothing is written before every item is checked.
-- Only rows with no rate are filled, and a manual month row is never overwritten.
create function public.set_fx_rates(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Africa/Cairo')::date;
  x jsonb; cur text; d date; r numeric; n int;
  n_rows int := 0; n_months int := 0;
begin
  if coalesce(p->>'token', '') = ''
     or p->>'token' is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  if jsonb_typeof(p->'rates') is distinct from 'array' or jsonb_array_length(p->'rates') > 1000 then
    raise exception 'rates must be an array of at most 1000 items';
  end if;

  -- Validate everything first.
  for x in select e from jsonb_array_elements(p->'rates') e loop
    if jsonb_typeof(x) is distinct from 'object'
       or coalesce(x->>'currency', '') !~ '^[A-Z]{3}$' or x->>'currency' = 'EGP'
       or coalesce(x->>'day', '') !~ '^\d{4}-\d{2}-\d{2}$'
       or jsonb_typeof(x->'egp_per_unit') is distinct from 'number' then
      raise exception 'bad rate item';
    end if;
    d := (x->>'day')::date;  -- an impossible date (e.g. 2026-02-30) raises here
    r := (x->>'egp_per_unit')::numeric;
    if d > today then
      raise exception 'rate day is in the future';
    end if;
    -- USD bounds from the task; other currencies (e.g. JPY < 1 EGP, KWD > 100 EGP) get wider ones.
    if (x->>'currency' = 'USD' and r not between 1 and 1000)
       or (x->>'currency' <> 'USD' and r not between 0.001 and 10000) then
      raise exception 'rate out of range';
    end if;
  end loop;

  for x in select e from jsonb_array_elements(p->'rates') e loop
    cur := x->>'currency';
    d := (x->>'day')::date;
    r := round((x->>'egp_per_unit')::numeric, 8);  -- fx_rate / egp_per_unit are numeric(18,8)

    -- fx_rate is null: never touches a row that already has a rate, so manual wins.
    update public.transactions t set fx_rate = r, fx_source = 'api'
    where t.currency = cur and t.fx_rate is null
      and (t.occurred_at at time zone 'Africa/Cairo')::date = d;
    get diagnostics n = row_count;
    n_rows := n_rows + n;

    if d = today or extract(day from d + 1) = 1 then
      insert into public.fx_rates as f (currency, month, egp_per_unit, source)
      values (cur, date_trunc('month', d)::date, r, 'api')
      on conflict (currency, month) do update
        set egp_per_unit = excluded.egp_per_unit, source = 'api'
        where f.source <> 'manual';
      get diagnostics n = row_count;
      n_months := n_months + n;
    end if;
  end loop;

  return jsonb_build_object('rows_filled', n_rows, 'months_set', n_months);
end $$;
revoke all on function public.set_fx_rates(jsonb) from public, authenticated;
grant execute on function public.set_fx_rates(jsonb) to anon;
$sql07$;
  perform set_config('views_check.applied', current_setting('views_check.applied') || ' 007:embedded', true);
end $mig$;

do $mig$
begin
  -- 008 only replaces function bodies; "live" = ingest() already has the fail-closed check.
  if position('coalesce(p->>''token'', '''') = ''''' in
             (select prosrc from pg_proc where oid = 'public.ingest(jsonb)'::regprocedure)) > 0 then
    raise notice 'migration 008: already applied, testing live state';
    perform set_config('views_check.applied', current_setting('views_check.applied') || ' 008:live', true);
    return;
  end if;
  raise notice 'migration 008: not live, applying inside this transaction';
  execute $sql08$
-- 008: the sync token check fails closed (task 003 finding).
-- Before: if the ingest_token row was missing, `null is distinct from null` was false,
-- so a call without a token passed. Now an empty or missing token, a missing config row,
-- or a mismatch all raise 'bad token'. Only the token check changes; bodies, signatures,
-- security definer and search_path are the same as in 001.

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

  insert into merchants (id, display_name)
    select distinct x->>'merchant_id', x->>'merchant_id' from jsonb_array_elements(coalesce(p->'tx','[]')) x
    where coalesce(x->>'merchant_id','') <> ''
  on conflict (id) do nothing;
  get diagnostics n_m = row_count;

  insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id)
    select x->>'tx_id', (x->>'datetime')::timestamptz, x->>'bank', x->>'account_id', x->>'kind',
           x->>'currency', (x->>'amount')::numeric, nullif(x->>'merchant_id','')
    from jsonb_array_elements(coalesce(p->'tx','[]')) x
  on conflict (id) do nothing;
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

create or replace function merchant_categories(token text) returns table (merchant_id text, category_id text)
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(token, '') = ''
     or token is distinct from (select value from private.config where key = 'ingest_token') then
    raise exception 'bad token';
  end if;
  return query select m.id, m.category_id from merchants m;
end $$;
revoke all on function merchant_categories(text) from public, authenticated;
grant execute on function merchant_categories(text) to anon;
$sql08$;
  perform set_config('views_check.applied', current_setting('views_check.applied') || ' 008:embedded', true);
end $mig$;

do $mig$
begin
  -- 009 adds categories.color_hex; "live" = that column exists.
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'categories' and column_name = 'color_hex') then
    raise notice 'migration 009: already applied, testing live state';
    perform set_config('views_check.applied', current_setting('views_check.applied') || ' 009:live', true);
    return;
  end if;
  raise notice 'migration 009: not live, applying inside this transaction';
  execute $sql09$
-- 009: custom colours for categories and tags; categories.icon can hold any Lucide icon name.
-- NOT APPLIED by the task that wrote it (053). Task 057 applies it.
--
-- What changes and why:
--   * categories.color_hex and tags.color_hex: nullable text '#RRGGBB'. Existing rows stay null.
--   * Decision: `color` (smallint preset 0..9 -> --pal-N) stays required as the fallback preset.
--     categories.owner_insert keeps `color is not null` and tags.color stays not null.
--     A custom row stores color_hex plus a preset index in color; the web sends both.
--     So no policy changes: 005's owner_insert/owner_update on both tables never mention color_hex.
--   * categories.icon: the 16-name check from 005 is dropped and replaced by a named format check
--     (lowercase letters, digits, hyphen, 1..48 chars). Default 'card' and not null stay.
--     All 16 old names pass it, so existing rows are unchanged. The DB does not know which names
--     exist in Lucide; the web falls back to the tag icon for an unknown name.
--   * Grants: column grants add to what 005 granted; the full 005 column lists are repeated here
--     anyway so each statement shows the whole set. icon grants are unchanged (already in 005).
--     Nothing for anon.
--   * Views: none select categories/tags colour or icon (v_spending reads only name and type;
--     the web reads the tables directly under 003/005 select grants), so no view changes.
-- ingest() and merchant_categories() are not changed; neither lists icon names.

-- ---------- colour ----------
alter table categories add column color_hex text check (color_hex ~ '^#[0-9A-Fa-f]{6}$');
alter table tags       add column color_hex text check (color_hex ~ '^#[0-9A-Fa-f]{6}$');

-- ---------- icon: drop 005's inline check by lookup (its name was generated, not chosen) ----------
do $$
declare r record; n int := 0;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_attribute a on a.attrelid = con.conrelid and a.attname = 'icon'
    where con.conrelid = 'public.categories'::regclass
      and con.contype = 'c'
      and con.conkey = array[a.attnum]
  loop
    execute format('alter table public.categories drop constraint %I', r.conname);
    n := n + 1;
  end loop;
  if n <> 1 then
    raise exception 'expected one icon check on categories, found %', n;
  end if;
end $$;

-- Postgres regex: $ is end of string only (not newline-sensitive), so a trailing newline fails.
alter table categories add constraint categories_icon_format check (icon ~ '^[a-z0-9-]{1,48}$');

-- ---------- grants (full 005 column sets plus color_hex) ----------
grant insert (name, name_ar, icon, color, color_hex, monthly_budget_egp) on categories to authenticated;
grant update (name, name_ar, icon, color, color_hex, disabled, monthly_budget_egp) on categories to authenticated;

grant insert (name, name_ar, color, color_hex) on tags to authenticated;
grant update (name, name_ar, color, color_hex, disabled) on tags to authenticated;
$sql09$;
  perform set_config('views_check.applied', current_setting('views_check.applied') || ' 009:embedded', true);
end $mig$;

do $mig$
begin
  -- 010 adds merchants.app_domain; "live" = that column exists.
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'merchants' and column_name = 'app_domain') then
    raise notice 'migration 010: already applied, testing live state';
    perform set_config('views_check.applied', current_setting('views_check.applied') || ' 010:live', true);
    return;
  end if;
  raise notice 'migration 010: not live, applying inside this transaction';
  execute $sql10$
-- 010: owner-set merchant name and app domain, plus a small logo per merchant filled by the Mac sync.
-- NOT APPLIED by the task that wrote it (072). Task 076 applies it, after 009.
--
-- What is stored (all on merchants, never on subscriptions: ingest() deletes and rebuilds
-- subscriptions on every sync, so user data there would be lost):
--   * display_name    (existing column): the owner's name for the merchant. Now checked: trimmed,
--                     1..80 chars, no control characters. ingest() still inserts it as the merchant
--                     id with `on conflict (id) do nothing`, so it never overwrites an owner name.
--   * app_domain      : lowercase hostname set by the owner, e.g. 'example.com'. No scheme, path,
--                     port, user-info, IP literal or trailing dot.
--   * logo_data       : a small raster image as a data: URI (png, x-icon, gif, jpeg, webp), at most
--                     28,000 chars (about 20 KB raw). Only the Mac sync writes it, via an RPC.
--   * logo_checked_at : when the sync last tried; a null logo with a recent check means
--                     "tried, nothing usable" and stops refetching for 30 days.
-- The domain is the only thing sent to the icon service, and only from the Mac sync; the database
-- itself never calls out. SVG is excluded because it can carry script. The browser shows the logo
-- as <img src="data:..."> so the CSP (img-src 'self' data:) is unchanged.
-- Changing app_domain clears the logo (trigger below) so the sync fetches the new one.
-- Grants: the web may update display_name and app_domain (added to 003's category_id grant).
-- Nobody gets a grant on logo_data or logo_checked_at; nothing for anon on the table.
-- 003's owner_update policy (using/with check is_owner(), no column list) covers the new columns.
-- ingest() and merchant_categories() are not changed.

-- ---------- columns ----------
alter table public.merchants
  add column app_domain      text,
  add column logo_data       text,
  add column logo_checked_at timestamptz;

-- ---------- checks (table checks bind every writer, including ingest()) ----------
alter table public.merchants
  add constraint merchants_display_name_check check (
    display_name is null
    or (char_length(btrim(display_name)) between 1 and 80
        and display_name = btrim(display_name)
        and display_name !~ '[[:cntrl:]]')),
  add constraint merchants_app_domain_check check (
    app_domain is null
    or (char_length(app_domain) <= 253
        and app_domain ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$')),
  add constraint merchants_logo_data_check check (
    logo_data is null
    or (char_length(logo_data) <= 28000
        and logo_data ~ '^data:image/(png|x-icon|gif|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$'));

-- ---------- trigger: a new domain clears the old logo ----------
-- Coexists with merchants_categorise (001), which only reacts to category changes; this one only
-- fires on app_domain updates and only touches logo_data and logo_checked_at.
create function public.merchants_logo_reset() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.app_domain is distinct from old.app_domain then
    new.logo_data := null;
    new.logo_checked_at := null;
  end if;
  return new;
end $$;
revoke all on function public.merchants_logo_reset() from public, anon, authenticated;
create trigger merchants_logo_reset before update of app_domain on public.merchants
  for each row execute function public.merchants_logo_reset();

-- ---------- grants ----------
grant update (display_name, app_domain) on public.merchants to authenticated;

-- ---------- merchant_logo_todo ----------
-- Merchants with a domain and no logo, not tried in the last 30 days. Id and domain only, at most 100.
create function public.merchant_logo_todo(token text) returns table (merchant_id text, app_domain text)
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(token, '') = ''
     or token is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  return query
  select m.id, m.app_domain from public.merchants m
  where m.app_domain is not null and m.logo_data is null
    and (m.logo_checked_at is null or m.logo_checked_at < now() - interval '30 days')
  order by m.id
  limit 100;
end $$;
revoke all on function public.merchant_logo_todo(text) from public, authenticated;
grant execute on function public.merchant_logo_todo(text) to anon;

-- ---------- set_merchant_logos ----------
-- p = {token, logos: [{merchant_id, app_domain, logo_data | null}]}, at most 100.
-- Writes only logo_data and logo_checked_at, and only where the domain still matches, so a domain
-- the owner changed during the fetch is not overwritten. logo_data null = tried, nothing usable.
-- A bad entry (not an object, missing id/domain, logo not a string or failing the pattern/length)
-- is skipped and counted, never stored and never raising. An entry that matches no row (unknown
-- id or changed domain) also counts as skipped. Returns {saved, empty, skipped}.
create function public.set_merchant_logos(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  x jsonb; logo text; n int;
  n_saved int := 0; n_empty int := 0; n_skipped int := 0;
begin
  if coalesce(p->>'token', '') = ''
     or p->>'token' is distinct from (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  if jsonb_typeof(p->'logos') is distinct from 'array' or jsonb_array_length(p->'logos') > 100 then
    raise exception 'logos must be an array of at most 100 items';
  end if;

  for x in select e from jsonb_array_elements(p->'logos') e loop
    if jsonb_typeof(x) is distinct from 'object'
       or jsonb_typeof(x->'merchant_id') is distinct from 'string'
       or jsonb_typeof(x->'app_domain') is distinct from 'string'
       or coalesce(jsonb_typeof(x->'logo_data'), 'null') not in ('string', 'null') then
      n_skipped := n_skipped + 1;
      continue;
    end if;

    logo := x->>'logo_data';  -- JSON null or absent -> SQL null
    -- Same rule as merchants_logo_data_check, checked here so a bad logo skips instead of raising.
    if logo is not null
       and (char_length(logo) > 28000
            or logo !~ '^data:image/(png|x-icon|gif|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$') then
      n_skipped := n_skipped + 1;
      continue;
    end if;

    update public.merchants m set logo_data = logo, logo_checked_at = now()
    where m.id = x->>'merchant_id' and m.app_domain = x->>'app_domain';
    get diagnostics n = row_count;

    if n = 0 then
      n_skipped := n_skipped + 1;
    elsif logo is null then
      n_empty := n_empty + 1;
    else
      n_saved := n_saved + 1;
    end if;
  end loop;

  return jsonb_build_object('saved', n_saved, 'empty', n_empty, 'skipped', n_skipped);
end $$;
revoke all on function public.set_merchant_logos(jsonb) from public, authenticated;
grant execute on function public.set_merchant_logos(jsonb) to anon;
$sql10$;
  perform set_config('views_check.applied', current_setting('views_check.applied') || ' 010:embedded', true);
end $mig$;

-- ---------- 1c. migration 032 (task 337) ----------
-- Verbatim copy of supabase/migrations/032_xfer_out_spending.sql; needs 001..031 live. Skipped when 032 is
-- live (v_transactions.is_spend exists). Verify: python3 -I supabase/tests/live/check_embed.py ../views_check.sql 032_xfer_out_spending.sql
do $mig$
begin
  if exists (select 1 from pg_attribute where attrelid = 'public.v_transactions'::regclass and attname = 'is_spend' and not attisdropped) then
    raise notice 'migration 032: already applied, testing live state';
    perform set_config('views_check.applied', current_setting('views_check.applied') || ' 032:live', true);
    return;
  end if;
  raise notice 'migration 032: not live, applying inside this transaction';
  execute $sql032$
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
$sql032$;
  perform set_config('views_check.applied', current_setting('views_check.applied') || ' 032:embedded', true);
end $mig$;

-- ---------- 2. made-up test data (as the session role, i.e. postgres) ----------
insert into private.config (key, value) values ('ingest_token', 'zztest-token-not-real')
on conflict (key) do update set value = excluded.value;

insert into categories (id, name, type) values
  ('zz_test_a', 'ZZTEST Category A', 'expense'),
  ('zz_test_b', 'ZZTEST Category B', 'expense'),
  ('zz_test_cash', 'ZZTEST Cash', 'cash'),
  ('zz_test_xfer', 'ZZTEST Transfer', 'transfer')
on conflict (id) do nothing;
insert into accounts (id, bank, type) values ('ZZTEST:0000', 'CIB', 'credit card') on conflict (id) do nothing;
insert into tags (id, name, name_ar, color) values
  ('zztest-vtag-h', 'ZZTEST hand', 'ZZTEST hand', 1),
  ('zztest-vtag-s', 'ZZTEST since', 'ZZTEST since', 2),
  ('zztest-vtag-u', 'ZZTEST until', 'ZZTEST until', 3),
  ('zztest-vtag-b', 'ZZTEST both', 'ZZTEST both', 4);

-- Bank (SMS) rows: one temp table drives both raw_sms and transactions.
-- Months: 01 and 02 give month rates; 03 spending/cash/USD/EUR; 04 tags; 05 set_fx_rates;
-- 06 foreign refund (foreign_net_egp); 07 foreign flow rows and a declined foreign row.
create temp table zz_tx (id text, ts timestamptz, kind text, cur text, amt numeric, cat text, rate numeric);
insert into zz_tx values
  -- 2000-01: plain EGP row, no USD rate on or before this month
  ('zztest-v-m01', '2000-01-10 10:00+00', 'charge', 'EGP', 10.00, 'zz_test_a', null),
  -- 2000-02: has its own manual USD rate (inserted below)
  ('zztest-v-m02', '2000-02-10 10:00+00', 'charge', 'EGP', 10.00, 'zz_test_a', null),
  -- 2000-03: main month
  ('zztest-v-atm',    '2000-03-10 10:00+00', 'atm',          'EGP',  200.00, 'zz_test_cash', null),
  ('zztest-v-card1',  '2000-03-10 10:00+00', 'charge',       'EGP',  100.00, 'zz_test_a',    null),
  ('zztest-v-card2',  '2000-03-10 10:00+00', 'charge',       'EGP',   50.00, 'zz_test_b',    null),
  ('zztest-v-usd',    '2000-03-10 10:00+00', 'charge',       'USD',   10.00, 'zz_test_a',    50),
  ('zztest-v-eur',    '2000-03-10 10:00+00', 'charge',       'EUR',   10.00, 'zz_test_b',    60),
  ('zztest-v-usdp1',  '2000-03-10 10:00+00', 'charge',       'USD',    7.00, 'zz_test_a',    null),
  ('zztest-v-usdp2',  '2000-03-10 10:00+00', 'charge',       'USD',    3.00, 'zz_test_a',    null),
  ('zztest-v-eurp',   '2000-03-10 10:00+00', 'charge',       'EUR',    4.00, 'zz_test_b',    null),
  ('zztest-v-refund', '2000-03-10 10:00+00', 'refund',       'EGP',   20.00, 'zz_test_a',    null),
  ('zztest-v-xout',   '2000-03-10 10:00+00', 'xfer_out',     'EGP', 1000.00, null,           null),  -- 032: an override would make it spending
  ('zztest-v-repay',  '2000-03-10 10:00+00', 'card_payment', 'EGP',  700.00, 'zz_test_xfer', null),
  -- 2000-04: tags. D = 2000-04-10, D-1 = 2000-04-09
  ('zztest-v-tag-d',    '2000-04-10 10:00+00', 'charge', 'EGP', 1.00, 'zz_test_a', null),
  ('zztest-v-tag-dm1',  '2000-04-09 10:00+00', 'charge', 'EGP', 1.00, 'zz_test_a', null),
  ('zztest-v-tag-hand', '2000-04-10 10:00+00', 'charge', 'EGP', 1.00, 'zz_test_a', null),
  ('zztest-v-tag-move', '2000-04-10 10:00+00', 'charge', 'EGP', 1.00, 'zz_test_a', null),
  -- 2000-05: one pending USD row (to be filled by set_fx_rates) and one with a manual rate
  ('zztest-v-fx-pend',   '2000-05-10 10:00+00', 'charge', 'USD', 10.00, 'zz_test_a', null),
  ('zztest-v-fx-manual', '2000-05-10 10:00+00', 'charge', 'USD', 10.00, 'zz_test_a', 40),
  -- 2000-06: a foreign refund in zz_test_a (USD at 50)
  ('zztest-v-n-usd', '2000-06-10 10:00+00', 'charge', 'USD', 10.00, 'zz_test_a', 50),
  ('zztest-v-n-ref', '2000-06-11 10:00+00', 'refund', 'USD',  2.00, 'zz_test_a', 50),
  ('zztest-v-n-egp', '2000-06-10 10:00+00', 'charge', 'EGP', 30.00, 'zz_test_a', null),
  -- 2000-07: USD flow rows with no rate yet (rated in the checks), an EGP ATM, a declined USD row
  ('zztest-v-fl-egp',     '2000-07-10 10:00+00', 'charge',       'EGP', 100.00, 'zz_test_a',    null),
  ('zztest-v-fl-atm-egp', '2000-07-10 10:00+00', 'atm',          'EGP',  50.00, 'zz_test_cash', null),
  ('zztest-v-fl-atm',     '2000-07-10 10:00+00', 'atm',          'USD',  10.00, 'zz_test_cash', null),
  ('zztest-v-fl-xout',    '2000-07-10 10:00+00', 'xfer_out',     'USD',  20.00, null,           null),  -- 032: no override
  ('zztest-v-fl-xin',     '2000-07-10 10:00+00', 'xfer_in',      'USD',  30.00, 'zz_test_xfer', null),
  ('zztest-v-fl-sal',     '2000-07-10 10:00+00', 'salary',       'USD',  40.00, 'zz_test_xfer', null),
  ('zztest-v-fl-repay',   '2000-07-10 10:00+00', 'card_payment', 'USD',   5.00, 'zz_test_xfer', null),
  ('zztest-v-fl-decl',    '2000-07-10 10:00+00', 'declined',     'USD',   9.00, 'zz_test_a',    null);
insert into raw_sms (id, received_at, sender, body, parsed)
  select id, ts, 'ZZTEST', 'Fake SMS ' || id, true from zz_tx;
insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, category_override, fx_rate, fx_source)
  select id, ts, 'CIB', 'ZZTEST:0000', kind, cur, amt, cat, rate, case when rate is not null then 'manual' end from zz_tx;
-- manual cash expense, 2000-03
insert into transactions (id, source, bank, kind, currency, occurred_at, amount, description, category_override) values
  ('zztest-v-cash', 'manual', 'cash', 'cash_expense', 'EGP', '2000-03-12 10:00+00', 30.00, 'ZZTEST cash', 'zz_test_a');

insert into transaction_tags (transaction_id, tag_id) values
  ('zztest-v-tag-hand', 'zztest-vtag-h'),
  ('zztest-v-tag-hand', 'zztest-vtag-b');   -- b is also inherited from the category: must show once, as hand-added
insert into category_tags (category_id, tag_id, since, until) values
  ('zz_test_a', 'zztest-vtag-s', '2000-04-10', null),   -- since D
  ('zz_test_a', 'zztest-vtag-u', null, '2000-04-10'),   -- until D
  ('zz_test_a', 'zztest-vtag-b', null, null);
insert into fx_rates (currency, month, egp_per_unit, source) values
  ('USD', '2000-02-01', 45, 'manual'),
  ('EUR', '2000-01-01', 99, 'manual');   -- a EUR rate must not leak into v_month_rates (USD only)

-- 032 (task 337), month 2000-08: outgoing transfers, spending only when categorised or hand-tagged.
-- ZZTEST:0008 holds the spending rows; ZZTEST:0009 only the account-tag transfer (its tag would reach every row).
insert into accounts (id, bank, type) values ('ZZTEST:0008', 'CIB', 'credit card'), ('ZZTEST:0009', 'CIB', 'credit card')
on conflict (id) do nothing;
insert into tags (id, name, name_ar, color) values ('zztest-vtag-x', 'ZZTEST xfer', 'ZZTEST xfer', 5);
-- category_source 'manual': otherwise merchants_categorise (001) replaces the category from the rules on insert.
insert into merchants (id, category_id, category_source) values ('ZZTEST X MER', 'zz_test_a', 'manual');
create temp table zz_x (id text, ts timestamptz, acct text, kind text, cur text, amt numeric, cat text, mer text);
insert into zz_x values
  ('zztest-v-x-plain', '2000-08-10 10:00+00', 'ZZTEST:0008', 'xfer_out', 'EGP', 100.00, null,           null),
  ('zztest-v-x-ovrxo', '2000-08-10 10:00+00', 'ZZTEST:0008', 'xfer_out', 'EGP', 200.00, 'transfer_out', null),
  ('zztest-v-x-food',  '2000-08-10 10:00+00', 'ZZTEST:0008', 'xfer_out', 'EGP', 300.00, 'zz_test_a',    'ZZTEST X MER'),
  ('zztest-v-x-tag',   '2000-08-10 10:00+00', 'ZZTEST:0008', 'xfer_out', 'EGP', 400.00, null,           null),
  ('zztest-v-x-usd',   '2000-08-10 10:00+00', 'ZZTEST:0008', 'xfer_out', 'USD',  10.00, 'zz_test_a',    null),
  ('zztest-v-x-chg',   '2000-08-10 10:00+00', 'ZZTEST:0008', 'charge',   'EGP',  10.00, 'zz_test_a',    null),
  ('zztest-v-x-ref',   '2000-08-11 10:00+00', 'ZZTEST:0008', 'refund',   'EGP',   4.00, 'zz_test_a',    null),
  ('zztest-v-x-cat',   '2000-08-25 10:00+00', 'ZZTEST:0008', 'xfer_out', 'EGP',  50.00, null,           null),
  ('zztest-v-x-rng',   '2000-08-20 10:00+00', 'ZZTEST:0008', 'xfer_out', 'EGP',  60.00, null,           null),
  ('zztest-v-x-acct',  '2000-08-15 10:00+00', 'ZZTEST:0009', 'xfer_out', 'EGP',  70.00, null,           null);
insert into raw_sms (id, received_at, sender, body, parsed)
  select id, ts, 'ZZTEST', 'Fake SMS ' || id, true from zz_x;
insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, category_override, merchant_id)
  select id, ts, 'CIB', acct, kind, cur, amt, cat, mer from zz_x;
insert into transaction_tags (transaction_id, tag_id) values ('zztest-v-x-tag', 'zztest-vtag-x');
-- inherited only: a category tag on transfer_out (2000-08-25 only), a range on 2000-08-20, an account tag on ZZTEST:0009
insert into category_tags (category_id, tag_id, since, until) values ('transfer_out', 'zztest-vtag-x', '2000-08-25', '2000-08-26');
insert into tag_ranges (tag_id, since, until) values ('zztest-vtag-x', '2000-08-20', '2000-08-20');
insert into account_tags (account_id, tag_id) values ('ZZTEST:0009', 'zztest-vtag-x');

-- 037 (task 460), month 2000-09: any effective tag makes an outgoing transfer spending; exclusions remove one
-- inherited tag. Skipped until 037 is live. ZZTEST:0010 has an account tag; ZZTEST:0011 has none.
do $d037$
begin
  if to_regclass('public.transaction_tag_exclusions') is null then return; end if;
  insert into accounts (id, bank, type) values ('ZZTEST:0010', 'CIB', 'credit card'), ('ZZTEST:0011', 'CIB', 'credit card')
  on conflict (id) do nothing;
  insert into tags (id, name, name_ar, color) values
    ('zztest-vtag-r', 'ZZTEST range', 'ZZTEST range', 5), ('zztest-vtag-c', 'ZZTEST cat', 'ZZTEST cat', 5),
    ('zztest-vtag-a', 'ZZTEST acct', 'ZZTEST acct', 5);  -- zztest-vtag-h exists above
  create temp table zz_e (id text, ts timestamptz, acct text, kind text, amt numeric);
  insert into zz_e values
    ('zztest-v-e-rng',  '2000-09-10 10:00+00', 'ZZTEST:0011', 'xfer_out', 100.00),  -- range tag only
    ('zztest-v-e-exc',  '2000-09-11 10:00+00', 'ZZTEST:0011', 'xfer_out', 200.00),  -- same range tag, excluded
    ('zztest-v-e-cat',  '2000-09-12 10:00+00', 'ZZTEST:0011', 'xfer_out', 300.00),  -- category tag on transfer_out
    ('zztest-v-e-acct', '2000-09-14 10:00+00', 'ZZTEST:0010', 'xfer_out', 400.00),  -- account tag
    ('zztest-v-e-in',   '2000-09-15 10:00+00', 'ZZTEST:0010', 'xfer_in',  500.00),  -- account tag, incoming
    ('zztest-v-e-hand', '2000-09-16 10:00+00', 'ZZTEST:0011', 'xfer_out', 600.00);  -- hand tag + exclusion of it
  insert into raw_sms (id, received_at, sender, body, parsed) select id, ts, 'ZZTEST', 'Fake SMS ' || id, true from zz_e;
  insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount)
    select id, ts, 'CIB', acct, kind, 'EGP', amt from zz_e;
  insert into tag_ranges (tag_id, since, until) values ('zztest-vtag-r', '2000-09-10', '2000-09-11');
  insert into category_tags (category_id, tag_id, since, until) values ('transfer_out', 'zztest-vtag-c', '2000-09-12', '2000-09-13');
  insert into account_tags (account_id, tag_id) values ('ZZTEST:0010', 'zztest-vtag-a');
  insert into transaction_tags (transaction_id, tag_id) values ('zztest-v-e-hand', 'zztest-vtag-h');
  insert into transaction_tag_exclusions (transaction_id, tag_id) values
    ('zztest-v-e-exc', 'zztest-vtag-r'), ('zztest-v-e-hand', 'zztest-vtag-h');
end $d037$;

-- ---------- 3. check harness ----------
create temp table views_results (n serial, check_name text, result text, detail text);

-- p_sql must return one value; it is compared as text with p_expect (null expects null).
create function pg_temp.chk(p_name text, p_sql text, p_expect text) returns void language plpgsql as $f$
declare v text; v_msg text; v_pass boolean;
begin
  begin
    execute p_sql into v;
  exception when others then
    v_msg := sqlstate || ': ' || sqlerrm;
  end;
  v_pass := v_msg is null and v is not distinct from p_expect;
  insert into views_results (check_name, result, detail) values (p_name,
    case when v_pass then 'PASS' else 'FAIL' end,
    case when v_pass then 'expect ' || coalesce(p_expect, 'null')
         else format('expect %s; got %s', coalesce(p_expect, 'null'), coalesce(v_msg, v, 'null')) end);
  raise notice '% %', case when v_pass then 'PASS' else 'FAIL' end, p_name;
end $f$;

-- ---------- 4. checks ----------
do $$
declare
  t constant text := $q$select round(%I, 2)::text from v_monthly_totals where month = '2000-03'$q$;
  t7 constant text := $q$select round(%I, 2)::text from v_monthly_totals where month = '2000-07'$q$;
  col text;
begin
  -- month 2000-03 totals (all EGP). card 150 = 100+50; foreign 1100 = 10*50 + 10*60; cash 30; refund 20
  perform pg_temp.chk('ATM not in spent_egp: spent = 150+1100+30-20', format(t, 'spent_egp'), '1260.00');
  perform pg_temp.chk('ATM in cash_withdrawn_egp', format(t, 'cash_withdrawn_egp'), '200.00');
  perform pg_temp.chk('card_egp counts EGP card charges only', format(t, 'card_egp'), '150.00');
  perform pg_temp.chk('foreign_egp = USD 10*50 + EUR 10*60 (pending rows excluded)', format(t, 'foreign_egp'), '1100.00');
  perform pg_temp.chk('foreign_count = 2 rated foreign charges', $q$select foreign_count::text from v_monthly_totals where month = '2000-03'$q$, '2');
  perform pg_temp.chk('manual cash expense in cash_spent_egp', format(t, 'cash_spent_egp'), '30.00');
  perform pg_temp.chk('refund subtracts: refunds_egp = 20', format(t, 'refunds_egp'), '20.00');
  perform pg_temp.chk('spent_egp = card + foreign + cash_spent - refunds',
    $q$select (spent_egp = coalesce(card_egp,0) + coalesce(foreign_egp,0) + coalesce(cash_spent_egp,0) - coalesce(refunds_egp,0))::text
       from v_monthly_totals where month = '2000-03'$q$, 'true');
  perform pg_temp.chk('outgoing transfer not in spent_egp, shown in transfers_out_egp', format(t, 'transfers_out_egp'), '1000.00');
  perform pg_temp.chk('card repayment not in spent_egp, shown in card_repayments_egp', format(t, 'card_repayments_egp'), '700.00');
  perform pg_temp.chk('tx_count = 5 (2 card, 2 foreign, 1 cash; refund not counted)',
    $q$select tx_count::text from v_monthly_totals where month = '2000-03'$q$, '5');

  -- pending foreign rows: in neither spent_egp nor foreign_egp (checked above), counted and kept per currency
  perform pg_temp.chk('foreign_pending_count = 3 (2 USD + 1 EUR)',
    $q$select foreign_pending_count::text from v_monthly_totals where month = '2000-03'$q$, '3');
  perform pg_temp.chk('foreign_pending USD = 10.00 (7+3)',
    $q$select (foreign_pending->>'USD')::numeric(14,2)::text from v_monthly_totals where month = '2000-03'$q$, '10.00');
  perform pg_temp.chk('foreign_pending EUR = 4.00, own key',
    $q$select (foreign_pending->>'EUR')::numeric(14,2)::text from v_monthly_totals where month = '2000-03'$q$, '4.00');
  perform pg_temp.chk('foreign_pending has only USD and EUR keys (never added together)',
    $q$select (select count(*) from jsonb_object_keys(foreign_pending))::text from v_monthly_totals where month = '2000-03'$q$, '2');
  perform pg_temp.chk('pending USD row has null spend_amount and rate_pending true',
    $q$select (spend_amount is null and rate_pending)::text from v_transactions where id = 'zztest-v-usdp1'$q$, 'true');
  perform pg_temp.chk('rated USD row: amount_egp = 10*50',
    $q$select amount_egp::text from v_transactions where id = 'zztest-v-usd'$q$, '500.00');
  perform pg_temp.chk('rated EUR row: amount_egp = 10*60',
    $q$select amount_egp::text from v_transactions where id = 'zztest-v-eur'$q$, '600.00');

  -- v_monthly_summary
  perform pg_temp.chk('sum of summary spent_egp over categories = totals spent_egp',
    $q$select ((select sum(spent_egp) from v_monthly_summary where month = '2000-03')
              = (select spent_egp from v_monthly_totals where month = '2000-03'))::text$q$, 'true');
  perform pg_temp.chk('summary zz_test_a = 100 + 30 cash + 500 USD - 20 refund',
    $q$select round(spent_egp, 2)::text from v_monthly_summary where month = '2000-03' and category_id = 'zz_test_a'$q$, '610.00');
  -- 049 #14: v_monthly_summary.foreign_egp was renamed foreign_net_egp (charges minus refunds)
  perform pg_temp.chk('summary zz_test_a foreign_net_egp = 500',
    $q$select round(foreign_net_egp, 2)::text from v_monthly_summary where month = '2000-03' and category_id = 'zz_test_a'$q$, '500.00');
  perform pg_temp.chk('v_monthly_summary has a foreign_net_egp column',
    $q$select count(*)::text from information_schema.columns
       where table_schema = 'public' and table_name = 'v_monthly_summary' and column_name = 'foreign_net_egp'$q$, '1');
  perform pg_temp.chk('v_monthly_summary has no foreign_egp column',
    $q$select count(*)::text from information_schema.columns
       where table_schema = 'public' and table_name = 'v_monthly_summary' and column_name = 'foreign_egp'$q$, '0');
  perform pg_temp.chk('2000-06 summary zz_test_a foreign_net_egp = 500 - 100 USD refund',
    $q$select round(foreign_net_egp, 2)::text from v_monthly_summary where month = '2000-06' and category_id = 'zz_test_a'$q$, '400.00');
  perform pg_temp.chk('2000-06 summary zz_test_a spent_egp = 30 + 500 - 100',
    $q$select round(spent_egp, 2)::text from v_monthly_summary where month = '2000-06' and category_id = 'zz_test_a'$q$, '430.00');
  perform pg_temp.chk('2000-06 totals foreign_egp is foreign charges only (500)',
    $q$select round(foreign_egp, 2)::text from v_monthly_totals where month = '2000-06'$q$, '500.00');
  perform pg_temp.chk('2000-06 totals refunds_egp includes the USD refund (100)',
    $q$select round(refunds_egp, 2)::text from v_monthly_totals where month = '2000-06'$q$, '100.00');
  perform pg_temp.chk('2000-06 spent_egp = card + foreign + cash_spent - refunds',
    $q$select (spent_egp = coalesce(card_egp,0) + coalesce(foreign_egp,0) + coalesce(cash_spent_egp,0) - coalesce(refunds_egp,0))::text
       from v_monthly_totals where month = '2000-06'$q$, 'true');
  perform pg_temp.chk('summary zz_test_b = 50 + 600 EUR',
    $q$select round(spent_egp, 2)::text from v_monthly_summary where month = '2000-03' and category_id = 'zz_test_b'$q$, '650.00');
  perform pg_temp.chk('summary has no ATM / transfer / repayment category rows',
    $q$select count(*)::text from v_monthly_summary where month = '2000-03' and category_id in ('zz_test_cash','zz_test_xfer')$q$, '0');
  perform pg_temp.chk('cash expense is in its category (v_spending)',
    $q$select category_id from v_spending where id = 'zztest-v-cash'$q$, 'zz_test_a');

  -- tags (month 2000-04, D = 2000-04-10)
  perform pg_temp.chk('hand tag in tag_ids',
    $q$select ('zztest-vtag-h' = any(tag_ids))::text from v_transactions where id = 'zztest-v-tag-hand'$q$, 'true');
  perform pg_temp.chk('hand tag not in inherited_tag_ids',
    $q$select ('zztest-vtag-h' = any(inherited_tag_ids))::text from v_transactions where id = 'zztest-v-tag-hand'$q$, 'false');
  perform pg_temp.chk('since = D covers a row on D',
    $q$select ('zztest-vtag-s' = any(inherited_tag_ids))::text from v_transactions where id = 'zztest-v-tag-d'$q$, 'true');
  perform pg_temp.chk('since = D does not cover D-1',
    $q$select ('zztest-vtag-s' = any(tag_ids))::text from v_transactions where id = 'zztest-v-tag-dm1'$q$, 'false');
  perform pg_temp.chk('until = D covers D-1',
    $q$select ('zztest-vtag-u' = any(inherited_tag_ids))::text from v_transactions where id = 'zztest-v-tag-dm1'$q$, 'true');
  perform pg_temp.chk('until = D does not cover D',
    $q$select ('zztest-vtag-u' = any(tag_ids))::text from v_transactions where id = 'zztest-v-tag-d'$q$, 'false');
  perform pg_temp.chk('row on D has exactly both + since',
    $q$select (tag_ids = array['zztest-vtag-b','zztest-vtag-s'])::text from v_transactions where id = 'zztest-v-tag-d'$q$, 'true');
  perform pg_temp.chk('both hand-added and inherited: appears once in tag_ids (b, h, s)',
    $q$select (tag_ids = array['zztest-vtag-b','zztest-vtag-h','zztest-vtag-s'])::text from v_transactions where id = 'zztest-v-tag-hand'$q$, 'true');
  perform pg_temp.chk('both hand-added and inherited: not in inherited_tag_ids (only s)',
    $q$select (inherited_tag_ids = array['zztest-vtag-s'])::text from v_transactions where id = 'zztest-v-tag-hand'$q$, 'true');
  perform pg_temp.chk('before move: row inherits b and s from its category',
    $q$select (inherited_tag_ids = array['zztest-vtag-b','zztest-vtag-s'])::text from v_transactions where id = 'zztest-v-tag-move'$q$, 'true');
  update transactions set category_override = 'zz_test_b' where id = 'zztest-v-tag-move';
  perform pg_temp.chk('after move to another category: inherited tags gone',
    $q$select (inherited_tag_ids = '{}' and tag_ids = '{}')::text from v_transactions where id = 'zztest-v-tag-move'$q$, 'true');

  -- set_fx_rates (007), month 2000-05
  perform pg_temp.chk('before: 1 pending USD row in 2000-05, nothing spent from it',
    $q$select foreign_pending_count::text from v_monthly_totals where month = '2000-05'$q$, '1');
  perform pg_temp.chk('before: spent_egp 2000-05 counts only the manual-rate row (10*40)',
    $q$select round(spent_egp, 2)::text from v_monthly_totals where month = '2000-05'$q$, '400.00');
  perform pg_temp.chk('set_fx_rates fills exactly 1 row (the pending one)',
    $q$select (public.set_fx_rates('{"token":"zztest-token-not-real","rates":[{"currency":"USD","day":"2000-05-10","egp_per_unit":55}]}'::jsonb))->>'rows_filled'$q$, '1');
  perform pg_temp.chk('filled row: fx_rate 55, fx_source api, amount_egp 550',
    $q$select (fx_rate = 55 and fx_source = 'api' and amount_egp = 550)::text from transactions where id = 'zztest-v-fx-pend'$q$, 'true');
  perform pg_temp.chk('manual-rate row keeps rate 40 and source manual',
    $q$select (fx_rate = 40 and fx_source = 'manual' and amount_egp = 400)::text from transactions where id = 'zztest-v-fx-manual'$q$, 'true');
  perform pg_temp.chk('after: filled row counts in spent_egp (550 + 400)',
    $q$select round(spent_egp, 2)::text from v_monthly_totals where month = '2000-05'$q$, '950.00');
  perform pg_temp.chk('after: no pending rows left in 2000-05',
    $q$select coalesce(foreign_pending_count, 0)::text from v_monthly_totals where month = '2000-05'$q$, '0');
  perform pg_temp.chk('after: foreign_egp 2000-05 = 950',
    $q$select round(foreign_egp, 2)::text from v_monthly_totals where month = '2000-05'$q$, '950.00');

  -- 049 #13: foreign flow rows (2000-07). Pending: rate_pending, counted per currency, not in flow totals.
  -- Rated: in flow totals as amount * rate. Declined: never pending. Spending is unchanged either way.
  perform pg_temp.chk('pending USD flow rows (atm/xfer_out/xfer_in/salary/card_payment) are rate_pending',
    $q$select count(*)::text from v_transactions where id like 'zztest-v-fl-%' and currency = 'USD' and kind <> 'declined' and rate_pending$q$, '5');
  perform pg_temp.chk('declined USD row with no rate is not rate_pending',
    $q$select (fx_rate is null and not rate_pending)::text from v_transactions where id = 'zztest-v-fl-decl'$q$, 'true');
  perform pg_temp.chk('2000-07 foreign_pending_count = 5 flow rows (declined not counted)',
    $q$select foreign_pending_count::text from v_monthly_totals where month = '2000-07'$q$, '5');
  perform pg_temp.chk('2000-07 foreign_pending USD = 10+20+30+40+5 (declined 9 not added)',
    $q$select (foreign_pending->>'USD')::numeric(14,2)::text from v_monthly_totals where month = '2000-07'$q$, '105.00');
  perform pg_temp.chk('2000-07 foreign_pending has only the USD key',
    $q$select (select count(*) from jsonb_object_keys(foreign_pending))::text from v_monthly_totals where month = '2000-07'$q$, '1');
  perform pg_temp.chk('pending: cash_withdrawn_egp = EGP ATM 50 only', format(t7, 'cash_withdrawn_egp'), '50.00');
  perform pg_temp.chk('pending: transfers_out_egp null', format(t7, 'transfers_out_egp'), null);
  perform pg_temp.chk('pending: transfers_in_egp null', format(t7, 'transfers_in_egp'), null);
  perform pg_temp.chk('pending: salary_egp null', format(t7, 'salary_egp'), null);
  perform pg_temp.chk('pending: card_repayments_egp null', format(t7, 'card_repayments_egp'), null);
  perform pg_temp.chk('pending: 2000-07 spent_egp = 100 (EGP charge only)', format(t7, 'spent_egp'), '100.00');
  perform pg_temp.chk('pending: no flow or declined row in v_spending',
    $q$select count(*)::text from v_spending where id like 'zztest-v-fl-%' and id <> 'zztest-v-fl-egp'$q$, '0');
  update transactions set fx_rate = 50, fx_source = 'api'
    where id in ('zztest-v-fl-atm', 'zztest-v-fl-xout', 'zztest-v-fl-xin', 'zztest-v-fl-sal', 'zztest-v-fl-repay');
  perform pg_temp.chk('rated: flow rows no longer rate_pending',
    $q$select count(*)::text from v_transactions where id like 'zztest-v-fl-%' and rate_pending$q$, '0');
  perform pg_temp.chk('rated: 2000-07 foreign_pending_count = 0',
    $q$select foreign_pending_count::text from v_monthly_totals where month = '2000-07'$q$, '0');
  perform pg_temp.chk('rated: 2000-07 foreign_pending null',
    $q$select foreign_pending::text from v_monthly_totals where month = '2000-07'$q$, null);
  perform pg_temp.chk('rated: cash_withdrawn_egp = 50 + 10*50', format(t7, 'cash_withdrawn_egp'), '550.00');
  perform pg_temp.chk('rated: transfers_out_egp = 20*50', format(t7, 'transfers_out_egp'), '1000.00');
  perform pg_temp.chk('rated: transfers_in_egp = 30*50', format(t7, 'transfers_in_egp'), '1500.00');
  perform pg_temp.chk('rated: salary_egp = 40*50', format(t7, 'salary_egp'), '2000.00');
  perform pg_temp.chk('rated: card_repayments_egp = 5*50', format(t7, 'card_repayments_egp'), '250.00');
  perform pg_temp.chk('rated: 2000-07 spent_egp still 100', format(t7, 'spent_egp'), '100.00');
  perform pg_temp.chk('rated: still no flow or declined row in v_spending',
    $q$select count(*)::text from v_spending where id like 'zztest-v-fl-%' and id <> 'zztest-v-fl-egp'$q$, '0');

  -- 032 (task 337): xfer_out is spending only when categorised (not transfer_out) or hand-tagged. Month 2000-08.
  -- x: '<is_spend>/<spend_amount>' of one row in v_transactions
  perform pg_temp.chk('032 plain xfer_out: not spending, spend 0',
    $q$select is_spend || '/' || spend_amount from v_transactions where id = 'zztest-v-x-plain'$q$, 'false/0');
  perform pg_temp.chk('032 xfer_out overridden to transfer_out: not spending, spend 0',
    $q$select is_spend || '/' || spend_amount from v_transactions where id = 'zztest-v-x-ovrxo'$q$, 'false/0');
  perform pg_temp.chk('032 xfer_out overridden to an expense category: spending, spend = amount_egp',
    $q$select is_spend || '/' || spend_amount from v_transactions where id = 'zztest-v-x-food'$q$, 'true/300.00');
  perform pg_temp.chk('032 xfer_out with a hand tag: spending, category stays transfer_out',
    $q$select is_spend || '/' || spend_amount || '/' || category_id from v_transactions where id = 'zztest-v-x-tag'$q$, 'true/400.00/transfer_out');
  perform pg_temp.chk('032/037 inherited tags only (category, range, account): carries the tag, now spending (037)',
    $q$select string_agg(id || ':' || ('zztest-vtag-x' = any(inherited_tag_ids)) || '/' || is_spend || '/' || spend_amount, ',' order by id)
       from v_transactions where id in ('zztest-v-x-cat','zztest-v-x-rng','zztest-v-x-acct')$q$,
    'zztest-v-x-acct:true/true/70.00,zztest-v-x-cat:true/true/50.00,zztest-v-x-rng:true/true/60.00');
  perform pg_temp.chk('032 pending foreign spending xfer_out: spend null, rate_pending, like a charge',
    $q$select (is_spend and spend_amount is null and rate_pending)::text from v_transactions where id = 'zztest-v-x-usd'$q$, 'true');
  perform pg_temp.chk('032 other kinds keep spend_amount; is_spend only for charge, refund, cash_expense',
    $q$select string_agg(kind || ':' || is_spend || '/' || spend_amount, ',' order by kind) from v_transactions
       where id in ('zztest-v-card1','zztest-v-refund','zztest-v-cash','zztest-v-atm','zztest-v-fl-xin')$q$,
    'atm:false/0,cash_expense:true/30.00,charge:true/100.00,refund:true/-20.00,xfer_in:false/0');
  perform pg_temp.chk('032/037 v_spending: the five spending transfers, each under its category',
    $q$select string_agg(id || ':' || category_id, ',' order by id) from v_spending where id like 'zztest-v-x-%' and kind = 'xfer_out'$q$,
    'zztest-v-x-acct:transfer_out,zztest-v-x-cat:transfer_out,zztest-v-x-food:zz_test_a,zztest-v-x-rng:transfer_out,zztest-v-x-tag:transfer_out');
  perform pg_temp.chk('032 summary zz_test_a 2000-08 = 10 - 4 + 300',
    $q$select round(spent_egp, 2)::text from v_monthly_summary where month = '2000-08' and category_id = 'zz_test_a'$q$, '306.00');
  perform pg_temp.chk('032/037 summary transfer_out 2000-08 = 400 + 50 + 60 + 70 (any effective tag)',
    $q$select round(spent_egp, 2)::text from v_monthly_summary where month = '2000-08' and category_id = 'transfer_out'$q$, '580.00');
  perform pg_temp.chk('032/037 spent_egp 2000-08 = 10 - 4 + 300 + 400 + 50 + 60 + 70',
    $q$select round(spent_egp, 2)::text from v_monthly_totals where month = '2000-08'$q$, '886.00');
  perform pg_temp.chk('032/037 transfers_spent_egp 2000-08 = 300 + 400 + 50 + 60 + 70',
    $q$select round(transfers_spent_egp, 2)::text from v_monthly_totals where month = '2000-08'$q$, '880.00');
  perform pg_temp.chk('032/037 transfers_out_egp 2000-08 = non-spending only: 100 + 200',
    $q$select round(transfers_out_egp, 2)::text from v_monthly_totals where month = '2000-08'$q$, '300.00');
  perform pg_temp.chk('032 spent_egp = card + foreign + cash_spent + transfers_spent - refunds (2000-08)',
    $q$select (spent_egp = coalesce(card_egp,0) + coalesce(foreign_egp,0) + coalesce(cash_spent_egp,0)
                          + coalesce(transfers_spent_egp,0) - coalesce(refunds_egp,0))::text
       from v_monthly_totals where month = '2000-08'$q$, 'true');
  perform pg_temp.chk('032 v_merchants.spent_egp includes the spending transfer',
    $q$select round(spent_egp, 2)::text from v_merchants where id = 'ZZTEST X MER'$q$, '300.00');
  perform pg_temp.chk('032/037 v_accounts.spent_egp = 10 - 4 + 300 + 400 + 50 + 60 (pending USD left out)',
    $q$select round(spent_egp, 2)::text from v_accounts where id = 'ZZTEST:0008'$q$, '816.00');
  perform pg_temp.chk('032/037 v_accounts.spent_egp for the account-tag transfer only = 70',
    $q$select round(spent_egp, 2)::text from v_accounts where id = 'ZZTEST:0009'$q$, '70.00');
  delete from transaction_tags where transaction_id = 'zztest-v-x-tag';
  perform pg_temp.chk('032 removing the last hand tag makes it non-spending again (Q3)',
    $q$select is_spend || '/' || spend_amount from v_transactions where id = 'zztest-v-x-tag'$q$, 'false/0');

  -- v_month_rates: months 2000-01 (no USD rate), 2000-02 (own), 2000-03 (falls back to 2000-02)
  perform pg_temp.chk('own month rate: egp_per_usd 45',
    $q$select egp_per_usd::text from v_month_rates where month = '2000-02'$q$, '45.00000000');
  perform pg_temp.chk('own month rate: estimated false',
    $q$select estimated::text from v_month_rates where month = '2000-02'$q$, 'false');
  perform pg_temp.chk('missing month: earlier rate 45 used',
    $q$select egp_per_usd::text from v_month_rates where month = '2000-03'$q$, '45.00000000');
  perform pg_temp.chk('missing month: estimated true, rate_month 2000-02',
    $q$select (estimated and rate_month = '2000-02')::text from v_month_rates where month = '2000-03'$q$, 'true');
  perform pg_temp.chk('no earlier USD rate (and a EUR rate does not count): egp_per_usd null',
    $q$select egp_per_usd::text from v_month_rates where month = '2000-01'$q$, null);
  perform pg_temp.chk('no earlier USD rate: rate_month null',
    $q$select rate_month from v_month_rates where month = '2000-01'$q$, null);
  perform pg_temp.chk('v_month_rates has the 2000-01 row at all',
    $q$select count(*)::text from v_month_rates where month = '2000-01'$q$, '1');
  -- v_review (025): only uncategorised merchants with a transaction in the last month
  insert into raw_sms (id, received_at, sender, body, parsed) values
    ('zztest-v-rv-old', now() - interval '2 months', 'ZZTEST', 'Fake SMS old', true),
    ('zztest-v-rv-new', now() - interval '1 day', 'ZZTEST', 'Fake SMS new', true);
  insert into merchants (id, display_name) values ('ZZTEST RV OLD', 'ZZTEST RV OLD'), ('ZZTEST RV NEW', 'ZZTEST RV NEW');
  insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id) values
    ('zztest-v-rv-old', now() - interval '2 months', 'CIB', 'ZZTEST:0000', 'charge', 'EGP', 10, 'ZZTEST RV OLD'),
    ('zztest-v-rv-new', now() - interval '1 day', 'CIB', 'ZZTEST:0000', 'charge', 'EGP', 10, 'ZZTEST RV NEW');
  perform pg_temp.chk('v_review: merchant last seen 2 months ago is not listed',
    $q$select count(*)::text from v_review where merchant_id = 'ZZTEST RV OLD'$q$, '0');
  perform pg_temp.chk('v_review: merchant seen yesterday is listed',
    $q$select count(*)::text from v_review where merchant_id = 'ZZTEST RV NEW'$q$, '1');
end $$;

-- 037 (task 460), month 2000-09. Skipped until 037 is live.
do $c037$
begin
  if to_regclass('public.transaction_tag_exclusions') is null then return; end if;
  perform pg_temp.chk('037 v_transactions: excluded_tag_ids is the last column',
    $q$select attname::text from pg_attribute where attrelid = 'public.v_transactions'::regclass and not attisdropped
       order by attnum desc limit 1$q$, 'excluded_tag_ids');
  perform pg_temp.chk('037 xfer_out with only a range tag: spending, spend = amount, tag in tag_ids and inherited_tag_ids',
    $q$select is_spend || '/' || spend_amount || '/' || ('zztest-vtag-r' = any(tag_ids)) || '/' || ('zztest-vtag-r' = any(inherited_tag_ids))
       from v_transactions where id = 'zztest-v-e-rng'$q$, 'true/100.00/true/true');
  perform pg_temp.chk('037 range-tag xfer_out is in v_spending',
    $q$select count(*)::text from v_spending where id = 'zztest-v-e-rng'$q$, '1');
  perform pg_temp.chk('037 same row with the tag excluded: not spending, spend 0',
    $q$select is_spend || '/' || spend_amount from v_transactions where id = 'zztest-v-e-exc'$q$, 'false/0');
  perform pg_temp.chk('037 excluded tag is not in tag_ids or inherited_tag_ids',
    $q$select (not ('zztest-vtag-r' = any(tag_ids)) and not ('zztest-vtag-r' = any(inherited_tag_ids)))::text
       from v_transactions where id = 'zztest-v-e-exc'$q$, 'true');
  perform pg_temp.chk('037 excluded tag is in excluded_tag_ids',
    $q$select excluded_tag_ids::text from v_transactions where id = 'zztest-v-e-exc'$q$, '{zztest-vtag-r}');
  perform pg_temp.chk('037 excluded xfer_out is not in v_spending',
    $q$select count(*)::text from v_spending where id = 'zztest-v-e-exc'$q$, '0');
  perform pg_temp.chk('037 xfer_out with a category tag: spending, tag inherited',
    $q$select is_spend || '/' || spend_amount || '/' || ('zztest-vtag-c' = any(inherited_tag_ids)) from v_transactions where id = 'zztest-v-e-cat'$q$, 'true/300.00/true');
  perform pg_temp.chk('037 xfer_out with an account tag: spending, tag inherited',
    $q$select is_spend || '/' || spend_amount || '/' || ('zztest-vtag-a' = any(inherited_tag_ids)) from v_transactions where id = 'zztest-v-e-acct'$q$, 'true/400.00/true');
  perform pg_temp.chk('037 xfer_in with an inherited tag stays not spending',
    $q$select is_spend || '/' || spend_amount || '/' || ('zztest-vtag-a' = any(inherited_tag_ids)) from v_transactions where id = 'zztest-v-e-in'$q$, 'false/0/true');
  perform pg_temp.chk('037 hand tag + exclusion of the same tag: tag stays in tag_ids, row spending',
    $q$select is_spend || '/' || spend_amount || '/' || ('zztest-vtag-h' = any(tag_ids)) from v_transactions where id = 'zztest-v-e-hand'$q$, 'true/600.00/true');
  perform pg_temp.chk('037 hand tag + exclusion of the same tag: excluded_tag_ids empty',
    $q$select excluded_tag_ids::text from v_transactions where id = 'zztest-v-e-hand'$q$, '{}');
  perform pg_temp.chk('037 spent_egp 2000-09 = 100 + 300 + 400 + 600',
    $q$select round(spent_egp, 2)::text from v_monthly_totals where month = '2000-09'$q$, '1400.00');
  perform pg_temp.chk('037 transfers_spent_egp 2000-09 = 100 + 300 + 400 + 600',
    $q$select round(transfers_spent_egp, 2)::text from v_monthly_totals where month = '2000-09'$q$, '1400.00');
  perform pg_temp.chk('037 transfers_out_egp 2000-09 = the excluded row only (200)',
    $q$select round(transfers_out_egp, 2)::text from v_monthly_totals where month = '2000-09'$q$, '200.00');
  delete from transaction_tag_exclusions where transaction_id = 'zztest-v-e-exc';
  perform pg_temp.chk('037 removing the exclusion makes the row spending again',
    $q$select is_spend || '/' || spend_amount from v_transactions where id = 'zztest-v-e-exc'$q$, 'true/200.00');
end $c037$;

-- ---------- 5. report ----------
select n, result, check_name, detail from views_results order by n;

do $$
declare v_total int; v_fail int; v_report text;
begin
  select count(*), count(*) filter (where result <> 'PASS'),
         string_agg(format('%s %s %s', n, result, check_name)
                    || case when result <> 'PASS' then ' -- ' || detail else '' end, E'\n' order by n)
    into v_total, v_fail, v_report from views_results;
  if v_total = 0 then
    raise exception 'VIEWS_CHECK: no checks ran';
  end if;
  raise exception E'VIEWS_CHECK REPORT: % of % PASS, % FAIL (transaction aborted, nothing saved)\n%\n%',
    v_total - v_fail, v_total, v_fail, current_setting('views_check.applied', true), v_report;
end $$;

rollback;
