-- RLS / grants check for migrations 003_owner_rls.sql and 004..008 (cash/USD, categories/tags,
-- settings/fx_rates, FX sync RPCs, fail-closed token).
-- Runs on the live DB inside ONE transaction and never commits: everything is rolled back
-- (or aborted by the final report). Send the whole file as one query (Supabase MCP execute_sql).
--
-- How results come back:
--   * every check is recorded in temp table rls_results and also sent as RAISE NOTICE;
--   * a SELECT of rls_results runs before the end (visible if the client returns all result sets);
--   * the last DO block RAISES AN EXCEPTION carrying the full report when any check fails, or always
--     while rls_check.always_report = 'on' (default below). Errors are always shown by execute_sql,
--     and an aborted transaction saves nothing. Set it to 'off' to get "clean run = all pass".
--
-- Only made-up data: ids start with ZZTEST / zztest / zz_test, uuids are fake, token is fake.
-- The real owner_uid and ingest_token rows in private.config are overwritten inside the
-- transaction only and restored by rollback; they are never selected or printed.

begin;

select set_config('rls_check.always_report', 'on', true);
select set_config('rls_check.applied', 'migrations:', true);  -- which ones ran embedded vs live

-- ---------- 1. migration 003 ----------
-- Copy of supabase/migrations/003_owner_rls.sql (statements verbatim, header comment dropped).
-- Keep in sync by hand. Skipped when 003 is already live (is_owner() exists), so the script
-- tests the applied state after apply_migration.
do $mig$
begin
  if to_regprocedure('public.is_owner()') is not null then
    raise notice 'migration 003: already applied, testing live state';
    perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 003:live', true);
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
  perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 003:embedded', true);
end $mig$;

-- ---------- 1b. migrations 004..008 ----------
-- Full copies of supabase/migrations/00N_*.sql (file text verbatim, comments included). Keep in sync by
-- hand. Each one is skipped when it is already live, so the same script tests the state after task 021.
do $mig$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'transactions' and column_name = 'source') then
    raise notice 'migration 004: already applied, testing live state';
    perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 004:live', true);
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
  perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 004:embedded', true);
end $mig$;

do $mig$
begin
  if to_regclass('public.tags') is not null then
    raise notice 'migration 005: already applied, testing live state';
    perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 005:live', true);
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
  perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 005:embedded', true);
end $mig$;

do $mig$
begin
  if to_regclass('public.settings') is not null then
    raise notice 'migration 006: already applied, testing live state';
    perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 006:live', true);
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
  perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 006:embedded', true);
end $mig$;

do $mig$
begin
  if to_regprocedure('public.pending_fx_dates(text)') is not null then
    raise notice 'migration 007: already applied, testing live state';
    perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 007:live', true);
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
  perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 007:embedded', true);
end $mig$;

do $mig$
begin
  -- 008 only replaces function bodies; "live" = ingest() already has the fail-closed check.
  if position('coalesce(p->>''token'', '''') = ''''' in
             (select prosrc from pg_proc where oid = 'public.ingest(jsonb)'::regprocedure)) > 0 then
    raise notice 'migration 008: already applied, testing live state';
    perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 008:live', true);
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
  perform set_config('rls_check.applied', current_setting('rls_check.applied') || ' 008:embedded', true);
end $mig$;

-- ---------- 2. made-up test data (as the session role, i.e. postgres) ----------
insert into private.config (key, value) values
  ('owner_uid',    '00000000-0000-4000-8000-00000000a001'),
  ('ingest_token', 'zztest-token-not-real')
on conflict (key) do update set value = excluded.value;

insert into categories (id, name, type) values
  ('uncategorised', 'Uncategorised', 'expense'),
  ('zz_test_a', 'ZZTEST Category A', 'expense'),
  ('zz_test_b', 'ZZTEST Category B', 'expense'),
  ('zz_test_inst', 'ZZTEST Installment', 'installment'),
  ('zz_test_cash', 'ZZTEST Cash', 'cash'),
  ('zz_test_xfer', 'ZZTEST Transfer', 'transfer'),
  ('zz_test_inc', 'ZZTEST Income', 'income')
on conflict (id) do nothing;
-- name_ar on every test category, so only type/id rules can block an owner update.
update categories set name_ar = 'ZZTEST فئة', color = 1 where id like 'zz_test_%';

insert into tags (id, name, name_ar, color, disabled) values
  ('zztest-tag-1', 'ZZTEST Tag 1', 'ZZTEST وسم 1', 1, false),
  ('zztest-tag-2', 'ZZTEST Tag 2 off', 'ZZTEST وسم 2', 2, true);

insert into accounts (id, bank, type) values ('ZZTEST:0000', 'CIB', 'credit card');
insert into merchants (id, display_name) values ('ZZTEST SHOP 1', 'ZZTEST SHOP 1'), ('ZZTEST SHOP 2', 'ZZTEST SHOP 2');
-- Deterministic start even if a real rule matches the name (changing both columns keeps it non-manual).
update merchants set category_id = 'uncategorised', category_source = 'none' where id like 'ZZTEST SHOP %';
insert into raw_sms (id, received_at, sender, body, parsed) values
  ('zztest-sms-1', '2000-01-15 10:00+00', 'ZZTEST', 'Fake SMS: card charged 100.00 EGP at ZZTEST SHOP 1', true),
  ('zztest-sms-2', '2000-01-16 10:00+00', 'ZZTEST', 'Fake SMS: card charged 50.00 EGP at ZZTEST SHOP 2', true),
  ('zztest-sms-usd1', '2000-01-20 10:00+00', 'ZZTEST', 'Fake SMS: card charged 10.00 USD at ZZTEST SHOP 1', true),
  ('zztest-sms-usd2', '2000-01-20 10:00+00', 'ZZTEST', 'Fake SMS: card charged 10.00 USD at ZZTEST SHOP 1', true),
  ('zztest-sms-eur1', '2000-01-20 10:00+00', 'ZZTEST', 'Fake SMS: card charged 10.00 EUR at ZZTEST SHOP 1', true),
  ('zztest-sms-4', '2000-02-10 10:00+00', 'ZZTEST', 'Fake SMS: card charged 40.00 EGP at ZZTEST SHOP 2', true);
insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id, category_override) values
  ('zztest-sms-1', '2000-01-15 10:00+00', 'CIB', 'ZZTEST:0000', 'charge', 'EGP', 100.00, 'ZZTEST SHOP 1', 'zz_test_a'),
  ('zztest-sms-2', '2000-01-16 10:00+00', 'CIB', 'ZZTEST:0000', 'charge', 'EGP', 50.00, 'ZZTEST SHOP 2', null),
  ('zztest-sms-usd1', '2000-01-20 10:00+00', 'CIB', 'ZZTEST:0000', 'charge', 'USD', 10.00, 'ZZTEST SHOP 1', null),
  ('zztest-sms-usd2', '2000-01-20 10:00+00', 'CIB', 'ZZTEST:0000', 'charge', 'USD', 10.00, 'ZZTEST SHOP 1', null),
  ('zztest-sms-eur1', '2000-01-20 10:00+00', 'CIB', 'ZZTEST:0000', 'charge', 'EUR', 10.00, 'ZZTEST SHOP 1', null),
  ('zztest-sms-4', '2000-02-10 10:00+00', 'CIB', 'ZZTEST:0000', 'charge', 'EGP', 40.00, 'ZZTEST SHOP 2', null);
-- pending_fx_dates api_first_day (2024-03-02) boundary rows. pending_fx_dates returns no ids, so each
-- uses a made-up currency code (ZZB/ZZF/ZZD) that no real row has; checks filter on that code.
insert into raw_sms (id, received_at, sender, body, parsed) values
  ('zztest-sms-b0301', '2024-03-01 10:00+00', 'ZZTEST', 'Fake SMS: card charged 1.00 ZZB at ZZTEST SHOP 1', true),
  ('zztest-sms-b0302', '2024-03-02 10:00+00', 'ZZTEST', 'Fake SMS: card charged 1.00 ZZB at ZZTEST SHOP 1', true),
  ('zztest-sms-batm',  '2024-03-02 10:00+00', 'ZZTEST', 'Fake SMS: ATM withdrawal 1.00 ZZF', true),
  ('zztest-sms-bdecl', '2024-03-02 10:00+00', 'ZZTEST', 'Fake SMS: declined 1.00 ZZD at ZZTEST SHOP 1', true);
insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id, category_override) values
  ('zztest-sms-b0301', '2024-03-01 10:00+00', 'CIB', 'ZZTEST:0000', 'charge',   'ZZB', 1.00, 'ZZTEST SHOP 1', null),
  ('zztest-sms-b0302', '2024-03-02 10:00+00', 'CIB', 'ZZTEST:0000', 'charge',   'ZZB', 1.00, 'ZZTEST SHOP 1', null),
  ('zztest-sms-batm',  '2024-03-02 10:00+00', 'CIB', 'ZZTEST:0000', 'atm',      'ZZF', 1.00, null, null),
  ('zztest-sms-bdecl', '2024-03-02 10:00+00', 'CIB', 'ZZTEST:0000', 'declined', 'ZZD', 1.00, 'ZZTEST SHOP 1', null);
-- manual cash rows, inserted as postgres (fixed ids for the update/delete checks)
insert into transactions (id, source, bank, kind, currency, occurred_at, amount, description, category_override) values
  ('zztest-manual-1', 'manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30.00, 'ZZTEST cash 1', 'zz_test_a'),
  ('zztest-manual-2', 'manual', 'cash', 'cash_expense', 'EGP', '2000-01-19 10:00+00', 20.00, 'ZZTEST cash 2', 'zz_test_a');
insert into transaction_tags (transaction_id, tag_id) values ('zztest-manual-2', 'zztest-tag-1');
insert into category_tags (category_id, tag_id, since, until) values ('zz_test_a', 'zztest-tag-1', null, null);
insert into fx_rates (currency, month, egp_per_unit, source) values ('USD', '2000-02-01', 45, 'manual')
on conflict (currency, month) do nothing;
insert into subscriptions (id, merchant_id, cycle, per_cycle, currency, amount, monthly_cost, account_id, status, charges)
  values ('zztest-sub-1', 'ZZTEST SHOP 1', 'month', 1, 'EGP', 100.00, 100.00, 'ZZTEST:0000', 'active', 2);

-- objects created after 003 (as postgres) must not be reachable by anon/authenticated
create table public.zztest_newtable (id int);
create function public.zztest_newfn() returns int language sql as 'select 1';

-- ---------- 3. check harness ----------
create temp table rls_results (n serial, check_name text, result text, detail text);

-- p_role: 'anon' | 'authenticated' | null (stay session role). p_sql must return one number.
-- p_expect: positive (no error, > 0) | zero (no error, = 0) | zero_or_denied | denied (42501)
--           | raises (P0001, a RAISE EXCEPTION in our code) | error (any).
create function pg_temp.chk(p_name text, p_role text, p_uid text, p_sql text, p_expect text)
returns void language plpgsql as $f$
declare v_n numeric; v_state text; v_msg text; v_pass boolean;
begin
  if p_role is not null then
    -- function form of SET LOCAL request.jwt.claims / request.jwt.claim.sub / role
    perform set_config('request.jwt.claims',
      case when p_uid is null then json_build_object('role', p_role)::text
           else json_build_object('sub', p_uid, 'role', p_role)::text end, true);
    perform set_config('request.jwt.claim.sub', coalesce(p_uid, ''), true);
    perform set_config('role', p_role, true);
  end if;
  begin
    execute p_sql into v_n;
  exception when others then
    v_state := sqlstate; v_msg := sqlerrm;
  end;
  perform set_config('role', 'none', true);   -- back to the session role before writing results
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);

  v_pass := case p_expect
    when 'positive'       then v_state is null and v_n > 0
    when 'zero'           then v_state is null and v_n = 0
    when 'zero_or_denied' then v_state = '42501' or (v_state is null and v_n = 0)
    when 'denied'         then v_state = '42501'
    when 'raises'         then v_state = 'P0001'
    when 'error'          then v_state is not null
  end;
  insert into rls_results (check_name, result, detail) values (p_name,
    case when v_pass then 'PASS' else 'FAIL' end,
    'expect ' || p_expect || case when v_pass then '' when v_state is not null
      then format('; got error %s: %s', v_state, v_msg) else format('; got %s', v_n) end);
  raise notice '% % (%)', case when v_pass then 'PASS' else 'FAIL' end, p_name, p_expect;
end $f$;

-- ---------- 4. checks ----------
do $$
declare
  owner_id constant text := '00000000-0000-4000-8000-00000000a001';
  other_id constant text := '00000000-0000-4000-8000-00000000b002';
  tok constant text := 'zztest-token-not-real';
  rel text;
  rels constant text[] := array['categories','rules','accounts','merchants','raw_sms','transactions',
    'subscriptions','v_transactions','v_spending','v_monthly_summary','v_monthly_totals','v_review',
    'tags','transaction_tags','category_tags','settings','fx_rates','v_month_rates'];
  tbl_key constant text[][] := array[  -- table, where-clause matching only test data; owner delete denied
    ['categories','id = ''zz_test_a'''], ['rules','pattern = ''ZZTEST SHOP'''],
    ['accounts','id = ''ZZTEST:0000'''], ['merchants','id = ''ZZTEST SHOP 1'''],
    ['raw_sms','id = ''zztest-sms-1'''], ['subscriptions','id = ''zztest-sub-1'''],
    ['tags','id = ''zztest-tag-1'''], ['settings','true'], ['fx_rates','month = ''2000-02-01''']];
  -- writes by anon / non-owner: each must affect 0 rows or be denied
  writes constant text[] := array[
    $q$with i as (insert into tags (name, name_ar, color) values ('ZZTEST x', 'ZZTEST x', 1) returning 1) select count(*) from i$q$,
    $q$with u as (update tags set name = 'x' where id = 'zztest-tag-1' returning 1) select count(*) from u$q$,
    $q$with i as (insert into transaction_tags (transaction_id, tag_id) values ('zztest-sms-1', 'zztest-tag-1') returning 1) select count(*) from i$q$,
    $q$with d as (delete from transaction_tags where transaction_id = 'zztest-manual-2' returning 1) select count(*) from d$q$,
    $q$with i as (insert into category_tags (category_id, tag_id) values ('zz_test_b', 'zztest-tag-1') returning 1) select count(*) from i$q$,
    $q$with u as (update category_tags set until = '2000-01-01' where category_id = 'zz_test_a' returning 1) select count(*) from u$q$,
    $q$with d as (delete from category_tags where category_id = 'zz_test_a' returning 1) select count(*) from d$q$,
    $q$with u as (update settings set default_currency = 'USD' returning 1) select count(*) from u$q$,
    $q$with i as (insert into fx_rates (currency, month, egp_per_unit, source) values ('USD', '1999-12-01', 40, 'manual') returning 1) select count(*) from i$q$,
    $q$with u as (update fx_rates set egp_per_unit = 1 where month = '2000-02-01' returning 1) select count(*) from u$q$,
    $q$with i as (insert into categories (name, name_ar, icon, color) values ('ZZTEST x', 'ZZTEST x', 'cart', 1) returning 1) select count(*) from i$q$,
    $q$with u as (update categories set name = 'x' where id = 'zz_test_a' returning 1) select count(*) from u$q$,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 1, 'ZZTEST x', 'zz_test_a') returning 1) select count(*) from i$q$,
    $q$with u as (update transactions set amount = 1 where id = 'zztest-manual-1' returning 1) select count(*) from u$q$,
    $q$with u as (update transactions set fx_rate = 1, fx_source = 'manual' where id = 'zztest-sms-usd1' returning 1) select count(*) from u$q$,
    $q$with d as (delete from transactions where id = 'zztest-manual-1' returning 1) select count(*) from d$q$,
    $q$select count(*) from (select public.set_category_tag('zz_test_b', 'zztest-tag-1', true, true)) x$q$];
  write_names constant text[] := array['insert tags','update tags','insert transaction_tags','delete transaction_tags',
    'insert category_tags','update category_tags','delete category_tags','update settings','insert fx_rates',
    'update fx_rates','insert categories','update categories','insert manual transaction','update manual amount',
    'update fx_rate on USD row','delete manual transaction','set_category_tag add'];
  i int;
begin
  -- A. anon reads nothing, writes nothing
  foreach rel in array rels loop
    perform pg_temp.chk('anon select ' || rel, 'anon', null, format('select count(*) from public.%I', rel), 'zero_or_denied');
  end loop;
  perform pg_temp.chk('anon insert rules', 'anon', null,
    $q$with i as (insert into rules (priority, pattern, category_id) values (1, 'ZZTEST X', 'zz_test_a') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('anon update merchants', 'anon', null,
    $q$with u as (update merchants set category_id = 'zz_test_b' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'zero_or_denied');
  perform pg_temp.chk('anon update transactions', 'anon', null,
    $q$with u as (update transactions set note = 'x' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'zero_or_denied');
  perform pg_temp.chk('anon delete transactions', 'anon', null,
    $q$with d as (delete from transactions where id = 'zztest-sms-1' returning 1) select count(*) from d$q$, 'zero_or_denied');
  for i in 1 .. array_length(writes, 1) loop
    perform pg_temp.chk('anon ' || write_names[i], 'anon', null, writes[i], 'zero_or_denied');
  end loop;
  perform pg_temp.chk('anon execute is_owner()', 'anon', null, 'select public.is_owner()::int', 'denied');
  perform pg_temp.chk('anon execute reapply_rules()', 'anon', null, 'select public.reapply_rules()', 'denied');
  perform pg_temp.chk('anon execute rule_category()', 'anon', null, $q$select length(public.rule_category('ZZTEST SHOP 1'))$q$, 'denied');
  perform pg_temp.chk('anon execute set_category_tag() denied', 'anon', null,
    $q$select count(*) from (select public.set_category_tag('zz_test_b', 'zztest-tag-1', false, true)) x$q$, 'denied');
  perform pg_temp.chk('anon no execute on transactions_guard()', null, null,
    $q$select has_function_privilege('anon', 'public.transactions_guard()', 'execute')::int$q$, 'zero');
  perform pg_temp.chk('authenticated no execute on touch_updated_at()', null, null,
    $q$select has_function_privilege('authenticated', 'public.touch_updated_at()', 'execute')::int$q$, 'zero');

  -- A2. objects created later get no anon/authenticated grants (default privileges)
  perform pg_temp.chk('anon select new table denied', 'anon', null, 'select count(*) from public.zztest_newtable', 'denied');
  perform pg_temp.chk('owner select new table denied', 'authenticated', owner_id, 'select count(*) from public.zztest_newtable', 'denied');
  perform pg_temp.chk('anon execute new function denied', 'anon', null, 'select public.zztest_newfn()', 'denied');
  perform pg_temp.chk('owner execute new function denied', 'authenticated', owner_id, 'select public.zztest_newfn()', 'denied');
  perform pg_temp.chk('anon no execute on merchants_categorise()', null, null,
    $q$select has_function_privilege('anon', 'public.merchants_categorise()', 'execute')::int$q$, 'zero');
  perform pg_temp.chk('authenticated no execute on merchants_categorise()', null, null,
    $q$select has_function_privilege('authenticated', 'public.merchants_categorise()', 'execute')::int$q$, 'zero');

  -- B. authenticated non-owner reads nothing, writes nothing
  perform pg_temp.chk('non-owner is_owner() is false', 'authenticated', other_id, 'select public.is_owner()::int', 'zero');
  foreach rel in array rels loop
    perform pg_temp.chk('non-owner select ' || rel, 'authenticated', other_id, format('select count(*) from public.%I', rel), 'zero_or_denied');
  end loop;
  perform pg_temp.chk('non-owner update merchants.category_id (0 rows)', 'authenticated', other_id,
    $q$with u as (update merchants set category_id = 'zz_test_b' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'zero_or_denied');
  perform pg_temp.chk('non-owner update transactions.note (0 rows)', 'authenticated', other_id,
    $q$with u as (update transactions set note = 'x' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'zero_or_denied');
  perform pg_temp.chk('non-owner insert rules fails', 'authenticated', other_id,
    $q$with i as (insert into rules (priority, pattern, category_id) values (1, 'ZZTEST X', 'zz_test_a') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('non-owner delete transactions', 'authenticated', other_id,
    $q$with d as (delete from transactions where id = 'zztest-sms-1' returning 1) select count(*) from d$q$, 'zero_or_denied');
  for i in 1 .. array_length(writes, 1) loop
    perform pg_temp.chk('non-owner ' || write_names[i], 'authenticated', other_id, writes[i], 'zero_or_denied');
  end loop;
  perform pg_temp.chk('authenticated without sub reads nothing', 'authenticated', null, 'select count(*) from public.transactions', 'zero_or_denied');
  perform pg_temp.chk('non-owner writes left test rows unchanged', null, null,
    $q$select ((select count(*) from transaction_tags where transaction_id = 'zztest-manual-2') = 1
       and (select count(*) from category_tags where category_id = 'zz_test_a' and until is null) = 1
       and (select count(*) from category_tags where category_id = 'zz_test_b') = 0
       and (select count(*) from transactions where id = 'zztest-manual-1' and amount = 30) = 1
       and (select count(*) from transactions where id = 'zztest-sms-usd1' and fx_rate is null) = 1
       and (select count(*) from fx_rates where month = '2000-02-01' and egp_per_unit = 45) = 1
       and (select count(*) from tags where name like 'ZZTEST x%') = 0)::int$q$, 'positive');

  -- C. owner reads every table and view (test data guarantees rows in each)
  perform pg_temp.chk('owner is_owner() is true', 'authenticated', owner_id, 'select public.is_owner()::int', 'positive');
  foreach rel in array rels loop
    perform pg_temp.chk('owner select ' || rel, 'authenticated', owner_id, format('select count(*) from public.%I', rel), 'positive');
  end loop;

  -- D. owner column-limited writes (003, adjusted where 004 changed the grants)
  perform pg_temp.chk('owner update merchants.category_id -> category_source manual', 'authenticated', owner_id,
    $q$with u as (update merchants set category_id = 'zz_test_a' where id = 'ZZTEST SHOP 2' returning category_source)
       select count(*) from u where category_source = 'manual'$q$, 'positive');
  perform pg_temp.chk('owner update merchants.display_name denied', 'authenticated', owner_id,
    $q$with u as (update merchants set display_name = 'x' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update merchants.category_source denied', 'authenticated', owner_id,
    $q$with u as (update merchants set category_source = 'none' where id = 'ZZTEST SHOP 2' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update merchants.notes denied', 'authenticated', owner_id,
    $q$with u as (update merchants set notes = 'x' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update merchants.id denied', 'authenticated', owner_id,
    $q$with u as (update merchants set id = 'ZZTEST SHOP 9' where id = 'ZZTEST SHOP 1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update transactions.category_override', 'authenticated', owner_id,
    $q$with u as (update transactions set category_override = 'zz_test_b' where id = 'zztest-sms-2' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update transactions.note', 'authenticated', owner_id,
    $q$with u as (update transactions set note = 'zztest note' where id = 'zztest-sms-2' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update transactions.merchant_id denied', 'authenticated', owner_id,
    $q$with u as (update transactions set merchant_id = 'ZZTEST SHOP 2' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update categories.name (expense) passes', 'authenticated', owner_id,
    $q$with u as (update categories set name = 'ZZTEST Category A2' where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner insert merchants denied', 'authenticated', owner_id,
    $q$with i as (insert into merchants (id) values ('ZZTEST SHOP 8') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('owner insert categories with id column denied', 'authenticated', owner_id,
    $q$with i as (insert into categories (id, name, name_ar, color) values ('zz_test_x', 'x', 'x', 1) returning 1) select count(*) from i$q$, 'denied');

  -- D2. owner, transactions (004)
  perform pg_temp.chk('owner insert manual cash expense', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST cash insert', 'zz_test_a') returning source, sms_id, amount_egp)
       select count(*) from i where source = 'manual' and sms_id is null and amount_egp = 30$q$, 'positive');
  perform pg_temp.chk('owner insert manual with source sms fails', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('sms', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST x', 'zz_test_a') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner insert manual with kind charge fails', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'charge', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST x', 'zz_test_a') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner insert manual in USD fails', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'USD', '2000-01-18 10:00+00', 30, 'ZZTEST x', 'zz_test_a') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner insert manual with future Cairo date fails', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', now() + interval '2 days', 30, 'ZZTEST x', 'zz_test_a') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner insert manual with no category fails', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST x') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner insert manual with blank description fails', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, '   ', 'zz_test_a') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner insert manual with account_id fails', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override, account_id)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST x', 'zz_test_a', 'ZZTEST:0000') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner insert manual with merchant_id fails', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override, merchant_id)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST x', 'zz_test_a', 'ZZTEST SHOP 1') returning 1) select count(*) from i$q$, 'error');
  -- 049 #10: a manual row needs a spending (expense/installment) category
  perform pg_temp.chk('owner insert manual with installment category', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST cash inst', 'zz_test_inst') returning 1) select count(*) from i$q$, 'positive');
  perform pg_temp.chk('owner insert manual with cash-type category denied', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST x', 'zz_test_cash') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('owner insert manual with transfer-type category denied', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST x', 'zz_test_xfer') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('owner insert manual with income (salary) category denied', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST x', 'zz_test_inc') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('owner insert manual with nonexistent category denied', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST x', 'zz_test_nope') returning 1) select count(*) from i$q$, 'denied');
  -- 049 #11: description at most 200 characters
  perform pg_temp.chk('owner insert manual with 200-char description', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST ' || repeat('x', 193), 'zz_test_a') returning 1) select count(*) from i$q$, 'positive');
  perform pg_temp.chk('owner insert manual with 201-char description fails', 'authenticated', owner_id,
    $q$with i as (insert into transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
       values ('manual', 'cash', 'cash_expense', 'EGP', '2000-01-18 10:00+00', 30, 'ZZTEST ' || repeat('x', 194), 'zz_test_a') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner update manual amount', 'authenticated', owner_id,
    $q$with u as (update transactions set amount = 35 where id = 'zztest-manual-1' returning amount_egp) select count(*) from u where amount_egp = 35$q$, 'positive');
  perform pg_temp.chk('owner update manual date', 'authenticated', owner_id,
    $q$with u as (update transactions set occurred_at = '2000-01-17 10:00+00' where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update manual description', 'authenticated', owner_id,
    $q$with u as (update transactions set description = 'ZZTEST cash 1b' where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update manual description to 201 chars fails', 'authenticated', owner_id,
    $q$with u as (update transactions set description = 'ZZTEST ' || repeat('x', 194) where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'error');
  -- 049 #10: restrictive manual_spending_category keeps a manual row in a spending category
  perform pg_temp.chk('owner update manual category to cash type denied', 'authenticated', owner_id,
    $q$with u as (update transactions set category_override = 'zz_test_cash' where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update manual category to transfer type denied', 'authenticated', owner_id,
    $q$with u as (update transactions set category_override = 'zz_test_xfer' where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update manual category to income type denied', 'authenticated', owner_id,
    $q$with u as (update transactions set category_override = 'zz_test_inc' where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update manual category to installment', 'authenticated', owner_id,
    $q$with u as (update transactions set category_override = 'zz_test_inst' where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update manual category back to expense', 'authenticated', owner_id,
    $q$with u as (update transactions set category_override = 'zz_test_a' where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update SMS row category to cash type still allowed', 'authenticated', owner_id,
    $q$with u as (update transactions set category_override = 'zz_test_cash' where id = 'zztest-sms-2' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update manual date to future rejected (guard)', 'authenticated', owner_id,
    $q$with u as (update transactions set occurred_at = now() + interval '2 days' where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'raises');
  perform pg_temp.chk('owner update SMS amount rejected (guard)', 'authenticated', owner_id,
    $q$with u as (update transactions set amount = 1.00 where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'raises');
  perform pg_temp.chk('owner update SMS occurred_at rejected (guard)', 'authenticated', owner_id,
    $q$with u as (update transactions set occurred_at = now() where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'raises');
  perform pg_temp.chk('owner update SMS description rejected (guard)', 'authenticated', owner_id,
    $q$with u as (update transactions set description = 'x' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'raises');
  perform pg_temp.chk('owner update transactions.kind denied', 'authenticated', owner_id,
    $q$with u as (update transactions set kind = 'refund' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update manual kind denied', 'authenticated', owner_id,
    $q$with u as (update transactions set kind = 'charge' where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update source denied', 'authenticated', owner_id,
    $q$with u as (update transactions set source = 'sms' where id = 'zztest-manual-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update currency denied', 'authenticated', owner_id,
    $q$with u as (update transactions set currency = 'USD' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner set fx_rate on USD SMS row recomputes amount_egp', 'authenticated', owner_id,
    $q$with u as (update transactions set fx_rate = 50, fx_source = 'manual' where id = 'zztest-sms-usd1' returning amount_egp)
       select count(*) from u where amount_egp = 500$q$, 'positive');
  perform pg_temp.chk('owner set fx_rate on EGP row fails', 'authenticated', owner_id,
    $q$with u as (update transactions set fx_rate = 50, fx_source = 'manual' where id = 'zztest-sms-1' returning 1) select count(*) from u$q$, 'error');
  perform pg_temp.chk('owner set fx_rate without fx_source fails', 'authenticated', owner_id,
    $q$with u as (update transactions set fx_rate = 50 where id = 'zztest-sms-usd2' returning 1) select count(*) from u$q$, 'error');
  perform pg_temp.chk('owner delete manual row', 'authenticated', owner_id,
    $q$with d as (delete from transactions where id = 'zztest-manual-2' returning 1) select count(*) from d$q$, 'positive');
  perform pg_temp.chk('deleting manual row cascaded its transaction_tags', null, null,
    $q$select count(*) from transaction_tags where transaction_id = 'zztest-manual-2'$q$, 'zero');
  perform pg_temp.chk('owner delete SMS row deletes 0 rows', 'authenticated', owner_id,
    $q$with d as (delete from transactions where id = 'zztest-sms-1' returning 1) select count(*) from d$q$, 'zero');

  -- D3. owner, categories (005)
  perform pg_temp.chk('owner insert expense category', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar, icon, color) values ('ZZTEST New', 'ZZTEST جديد', 'cart', 2) returning type)
       select count(*) from i where type = 'expense'$q$, 'positive');
  perform pg_temp.chk('owner insert category with type cash fails', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar, color, type) values ('ZZTEST x', 'ZZTEST x', 2, 'cash') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner insert category with blank name_ar fails', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar, color) values ('ZZTEST x', ' ', 2) returning 1) select count(*) from i$q$, 'error');
  -- 049 #4: name_ar null is allowed (EN fallback); blank or over 40 chars is rejected by the policy
  perform pg_temp.chk('owner insert category with null name_ar passes', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, color) values ('ZZTEST no ar', 2) returning name_ar) select count(*) from i where name_ar is null$q$, 'positive');
  perform pg_temp.chk('owner insert category with 2-space name_ar denied', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar, color) values ('ZZTEST ar', '  ', 2) returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('owner insert category with 41-char name_ar denied', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar, color) values ('ZZTEST ar', repeat('ع', 41), 2) returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('owner insert category with 40-char name_ar passes', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar, color) values ('ZZTEST ar', repeat('ع', 40), 2) returning 1) select count(*) from i$q$, 'positive');
  perform pg_temp.chk('owner insert category with null colour fails', 'authenticated', owner_id,
    $q$with i as (insert into categories (name, name_ar) values ('ZZTEST x', 'ZZTEST x') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner update uncategorised affects 0 rows', 'authenticated', owner_id,
    $q$with u as (update categories set name = 'x' where id = 'uncategorised' returning 1) select count(*) from u$q$, 'zero');
  perform pg_temp.chk('owner update cash category affects 0 rows', 'authenticated', owner_id,
    $q$with u as (update categories set name = 'x' where id = 'zz_test_cash' returning 1) select count(*) from u$q$, 'zero');
  perform pg_temp.chk('owner update transfer category affects 0 rows', 'authenticated', owner_id,
    $q$with u as (update categories set name = 'x' where id = 'zz_test_xfer' returning 1) select count(*) from u$q$, 'zero');
  perform pg_temp.chk('owner update income category affects 0 rows', 'authenticated', owner_id,
    $q$with u as (update categories set name = 'x' where id = 'zz_test_inc' returning 1) select count(*) from u$q$, 'zero');
  perform pg_temp.chk('owner update categories.type denied', 'authenticated', owner_id,
    $q$with u as (update categories set type = 'income' where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update categories.id denied', 'authenticated', owner_id,
    $q$with u as (update categories set id = 'zz_test_y' where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update category with blank name_ar fails', 'authenticated', owner_id,
    $q$with u as (update categories set name_ar = ' ' where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'error');
  perform pg_temp.chk('owner update category name_ar to null passes', 'authenticated', owner_id,
    $q$with u as (update categories set name_ar = null where id = 'zz_test_b' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update category name_ar to 2 spaces denied', 'authenticated', owner_id,
    $q$with u as (update categories set name_ar = '  ' where id = 'zz_test_b' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update category name_ar to 41 chars denied', 'authenticated', owner_id,
    $q$with u as (update categories set name_ar = repeat('ع', 41) where id = 'zz_test_b' returning 1) select count(*) from u$q$, 'denied');
  perform pg_temp.chk('owner update category name_ar to 40 chars passes', 'authenticated', owner_id,
    $q$with u as (update categories set name_ar = repeat('ع', 40) where id = 'zz_test_b' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner set budget on expense category', 'authenticated', owner_id,
    $q$with u as (update categories set monthly_budget_egp = 1000 where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner clear budget on expense category', 'authenticated', owner_id,
    $q$with u as (update categories set monthly_budget_egp = null where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner budget 0 fails', 'authenticated', owner_id,
    $q$with u as (update categories set monthly_budget_egp = 0 where id = 'zz_test_a' returning 1) select count(*) from u$q$, 'error');
  perform pg_temp.chk('owner budget on system category affects 0 rows', 'authenticated', owner_id,
    $q$with u as (update categories set monthly_budget_egp = 1000 where id in ('uncategorised', 'zz_test_cash') returning 1) select count(*) from u$q$, 'zero');

  -- D4. owner, tags, transaction_tags, set_category_tag (005)
  perform pg_temp.chk('owner insert tag', 'authenticated', owner_id,
    $q$with i as (insert into tags (name, name_ar, color) values ('ZZTEST Tag new', 'ZZTEST وسم جديد', 3) returning 1) select count(*) from i$q$, 'positive');
  perform pg_temp.chk('owner update tag', 'authenticated', owner_id,
    $q$with u as (update tags set name = 'ZZTEST Tag 1b' where id = 'zztest-tag-1' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner insert transaction_tags', 'authenticated', owner_id,
    $q$with i as (insert into transaction_tags (transaction_id, tag_id) values ('zztest-sms-1', 'zztest-tag-1') returning 1) select count(*) from i$q$, 'positive');
  perform pg_temp.chk('owner delete transaction_tags', 'authenticated', owner_id,
    $q$with d as (delete from transaction_tags where transaction_id = 'zztest-sms-1' and tag_id = 'zztest-tag-1' returning 1) select count(*) from d$q$, 'positive');
  perform pg_temp.chk('owner insert transaction_tags with disabled tag fails', 'authenticated', owner_id,
    $q$with i as (insert into transaction_tags (transaction_id, tag_id) values ('zztest-sms-1', 'zztest-tag-2') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('set_category_tag add+past', 'authenticated', owner_id,
    $q$select count(*) from (select public.set_category_tag('zz_test_b', 'zztest-tag-1', true, true)) x$q$, 'positive');
  perform pg_temp.chk('add+past gives one (null, null) row', null, null,
    $q$select (count(*) = 1 and bool_and(since is null and until is null))::int from category_tags where category_id = 'zz_test_b'$q$, 'positive');
  perform pg_temp.chk('set_category_tag remove+past', 'authenticated', owner_id,
    $q$select count(*) from (select public.set_category_tag('zz_test_b', 'zztest-tag-1', false, true)) x$q$, 'positive');
  perform pg_temp.chk('remove+past leaves no rows', null, null,
    $q$select count(*) from category_tags where category_id = 'zz_test_b'$q$, 'zero');
  perform pg_temp.chk('set_category_tag add+future', 'authenticated', owner_id,
    $q$select count(*) from (select public.set_category_tag('zz_test_b', 'zztest-tag-1', true, false)) x$q$, 'positive');
  perform pg_temp.chk('set_category_tag add+future again (no-op)', 'authenticated', owner_id,
    $q$select count(*) from (select public.set_category_tag('zz_test_b', 'zztest-tag-1', true, false)) x$q$, 'positive');
  perform pg_temp.chk('add+future gives one (today, null) row', null, null,
    $q$select (count(*) = 1 and bool_and(since = (now() at time zone 'Africa/Cairo')::date and until is null))::int
       from category_tags where category_id = 'zz_test_b'$q$, 'positive');
  -- an older open row as well, so remove+future has one to close and one (since today) to delete
  insert into category_tags (category_id, tag_id, since, until) values ('zz_test_b', 'zztest-tag-1', '2000-01-01', null);
  perform pg_temp.chk('set_category_tag remove+future', 'authenticated', owner_id,
    $q$select count(*) from (select public.set_category_tag('zz_test_b', 'zztest-tag-1', false, false)) x$q$, 'positive');
  perform pg_temp.chk('remove+future closes old row at today, drops today row', null, null,
    $q$select (count(*) = 1 and bool_and(since = '2000-01-01' and until = (now() at time zone 'Africa/Cairo')::date))::int
       from category_tags where category_id = 'zz_test_b'$q$, 'positive');
  -- 049 #8: an open row with since > today is deleted (not closed to until < since); an older one is closed
  insert into category_tags (category_id, tag_id, since, until) values
    ('zz_test_b', 'zztest-tag-1', (now() at time zone 'Africa/Cairo')::date + 5, null),
    ('zz_test_b', 'zztest-tag-1', '2000-02-01', null);
  perform pg_temp.chk('set_category_tag remove+future with a since > today row does not raise', 'authenticated', owner_id,
    $q$select count(*) from (select public.set_category_tag('zz_test_b', 'zztest-tag-1', false, false)) x$q$, 'positive');
  perform pg_temp.chk('remove+future deleted the since > today row', null, null,
    $q$select count(*) from category_tags where category_id = 'zz_test_b' and since > (now() at time zone 'Africa/Cairo')::date$q$, 'zero');
  perform pg_temp.chk('remove+future closed the since < today row at today', null, null,
    $q$select count(*) from category_tags where category_id = 'zz_test_b' and since = '2000-02-01'
       and until = (now() at time zone 'Africa/Cairo')::date$q$, 'positive');
  perform pg_temp.chk('remove+future left no open zz_test_b row', null, null,
    $q$select count(*) from category_tags where category_id = 'zz_test_b' and until is null$q$, 'zero');
  -- 049 #9: a direct category_tags insert needs an enabled tag
  perform pg_temp.chk('owner insert category_tags with disabled tag denied', 'authenticated', owner_id,
    $q$with i as (insert into category_tags (category_id, tag_id) values ('zz_test_inc', 'zztest-tag-2') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('owner insert category_tags with enabled tag', 'authenticated', owner_id,
    $q$with i as (insert into category_tags (category_id, tag_id) values ('zz_test_inc', 'zztest-tag-1') returning 1) select count(*) from i$q$, 'positive');
  perform pg_temp.chk('set_category_tag add with disabled tag raises', 'authenticated', owner_id,
    $q$select count(*) from (select public.set_category_tag('zz_test_b', 'zztest-tag-2', true, false)) x$q$, 'raises');
  perform pg_temp.chk('set_category_tag null mode raises', 'authenticated', owner_id,
    $q$select count(*) from (select public.set_category_tag('zz_test_b', 'zztest-tag-1', true, null)) x$q$, 'raises');

  -- D5. owner, settings and fx_rates (006)
  perform pg_temp.chk('owner update default_currency USD', 'authenticated', owner_id,
    $q$with u as (update settings set default_currency = 'USD' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner update default_currency GBP fails', 'authenticated', owner_id,
    $q$with u as (update settings set default_currency = 'GBP' returning 1) select count(*) from u$q$, 'error');
  perform pg_temp.chk('owner insert settings denied', 'authenticated', owner_id,
    $q$with i as (insert into settings (default_currency) values ('EGP') returning 1) select count(*) from i$q$, 'denied');
  perform pg_temp.chk('owner insert fx_rates', 'authenticated', owner_id,
    $q$with i as (insert into fx_rates (currency, month, egp_per_unit, source) values ('USD', '1999-12-01', 48, 'manual') returning 1) select count(*) from i$q$, 'positive');
  perform pg_temp.chk('owner update fx_rates', 'authenticated', owner_id,
    $q$with u as (update fx_rates set egp_per_unit = 49 where currency = 'USD' and month = '1999-12-01' returning 1) select count(*) from u$q$, 'positive');
  perform pg_temp.chk('owner insert fx_rates not first of month fails', 'authenticated', owner_id,
    $q$with i as (insert into fx_rates (currency, month, egp_per_unit, source) values ('USD', '1999-11-15', 48, 'manual') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner insert fx_rates currency EGP fails', 'authenticated', owner_id,
    $q$with i as (insert into fx_rates (currency, month, egp_per_unit, source) values ('EGP', '1999-11-01', 1, 'manual') returning 1) select count(*) from i$q$, 'error');
  perform pg_temp.chk('owner insert fx_rates currency usd (lower case) fails', 'authenticated', owner_id,
    $q$with i as (insert into fx_rates (currency, month, egp_per_unit, source) values ('usd', '1999-11-01', 48, 'manual') returning 1) select count(*) from i$q$, 'error');

  -- E. owner inserts a rule; trigger rules_changed -> reapply_rules runs without permission error
  perform pg_temp.chk('owner insert rule (trigger runs)', 'authenticated', owner_id,
    $q$with i as (insert into rules (priority, pattern, category_id, note) values (-1000, 'ZZTEST SHOP', 'zz_test_b', 'zztest rule') returning 1)
       select count(*) from i$q$, 'positive');
  perform pg_temp.chk('owner insert rule with id column denied', 'authenticated', owner_id,
    $q$with i as (insert into rules (id, priority, pattern, category_id) overriding system value values (-1, 1, 'ZZTEST Y', 'zz_test_b') returning 1)
       select count(*) from i$q$, 'denied');
  perform pg_temp.chk('rule re-categorised non-manual merchant (SHOP 1 -> zz_test_b, rule)', null, null,
    $q$select count(*) from merchants where id = 'ZZTEST SHOP 1' and category_id = 'zz_test_b' and category_source = 'rule'$q$, 'positive');
  perform pg_temp.chk('rule left manual merchant alone (SHOP 2 stays zz_test_a, manual)', null, null,
    $q$select count(*) from merchants where id = 'ZZTEST SHOP 2' and category_id = 'zz_test_a' and category_source = 'manual'$q$, 'positive');

  -- F. owner cannot delete these (transactions: see D2)
  for i in 1 .. array_length(tbl_key, 1) loop
    perform pg_temp.chk('owner delete ' || tbl_key[i][1] || ' denied', 'authenticated', owner_id,
      format('with d as (delete from public.%I where %s returning 1) select count(*) from d', tbl_key[i][1], tbl_key[i][2]), 'denied');
  end loop;

  -- G. owner cannot call internal or sync functions directly
  perform pg_temp.chk('owner execute reapply_rules() denied', 'authenticated', owner_id, 'select public.reapply_rules()', 'denied');
  perform pg_temp.chk('owner execute rule_category() denied', 'authenticated', owner_id,
    $q$select length(public.rule_category('ZZTEST SHOP 1'))$q$, 'denied');
  perform pg_temp.chk('owner execute ingest() denied', 'authenticated', owner_id,
    $q$select jsonb_typeof(public.ingest('{"token":"zztest-token-not-real"}'::jsonb))::text::int$q$, 'denied');
  perform pg_temp.chk('owner execute merchant_categories() denied', 'authenticated', owner_id,
    $q$select count(*) from public.merchant_categories('zztest-token-not-real')$q$, 'denied');
  perform pg_temp.chk('owner execute rules_changed() denied', 'authenticated', owner_id,
    $q$select count(*) from (select public.rules_changed()) x$q$, 'error');
  perform pg_temp.chk('owner execute pending_fx_dates() denied', 'authenticated', owner_id,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real')$q$, 'denied');
  perform pg_temp.chk('owner execute set_fx_rates() denied', 'authenticated', owner_id,
    $q$select count(*) from (select public.set_fx_rates('{"token":"zztest-token-not-real","rates":[]}'::jsonb)) x$q$, 'denied');
  perform pg_temp.chk('non-owner execute pending_fx_dates() denied', 'authenticated', other_id,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real')$q$, 'denied');

  -- H. Mac sync path: anon key, rpc ingest {p: {...}} and merchant_categories {token}, as in mac-sync/sync.py
  perform pg_temp.chk('anon ingest with bad token raises', 'anon', null,
    $q$select (public.ingest('{"token":"zztest-wrong","sms":[],"accounts":[],"tx":[]}'::jsonb)->>'tx_added')::int$q$, 'raises');
  perform pg_temp.chk('anon merchant_categories with bad token raises', 'anon', null,
    $q$select count(*) from public.merchant_categories('zztest-wrong')$q$, 'raises');
  perform pg_temp.chk('anon ingest with empty token raises', 'anon', null,
    $q$select (public.ingest('{"token":"","sms":[],"accounts":[],"tx":[]}'::jsonb)->>'tx_added')::int$q$, 'raises');
  perform pg_temp.chk('anon merchant_categories with empty token raises', 'anon', null,
    $q$select count(*) from public.merchant_categories('')$q$, 'raises');
  perform pg_temp.chk('anon merchant_categories with token', 'anon', null,
    $q$select count(*) from public.merchant_categories('zztest-token-not-real') where merchant_id like 'ZZTEST SHOP %'$q$, 'positive');
  perform pg_temp.chk('anon ingest chunk (sms+accounts+tx+seed) adds 1 tx', 'anon', null,
    $q$select (public.ingest('{"token":"zztest-token-not-real",
       "sms":[{"sms_id":"zztest-sms-3","datetime":"2000-01-17T12:00:00+02:00","sender":"ZZTEST","text":"Fake SMS: charged 25.00 EGP at ZZTEST SHOP 3","parsed":true}],
       "accounts":[{"account_id":"ZZTEST:0001","bank":"CIB","type":"credit card"}],
       "tx":[{"tx_id":"zztest-sms-3","datetime":"2000-01-17T12:00:00+02:00","bank":"CIB","account_id":"ZZTEST:0001","kind":"charge","currency":"EGP","amount":25.0,"merchant_id":"ZZTEST SHOP 3"}],
       "seed":{"categories":[],"rules":[]}}'::jsonb)->>'tx_added')::int$q$, 'positive');
  perform pg_temp.chk('ingest wrote merchant ZZTEST SHOP 3', null, null,
    $q$select count(*) from merchants where id = 'ZZTEST SHOP 3'$q$, 'positive');
  perform pg_temp.chk('ingest row has source sms, sms_id = id, amount_egp = amount', null, null,
    $q$select count(*) from transactions where id = 'zztest-sms-3' and source = 'sms' and sms_id = id and amount_egp = amount and fx_rate is null$q$, 'positive');
  -- last: this call replaces all subscriptions (inside this transaction only)
  perform pg_temp.chk('anon ingest subscriptions call', 'anon', null,
    $q$select (jsonb_typeof(public.ingest('{"token":"zztest-token-not-real","subscriptions":[{"id":"zztest-sub-2","merchant_id":"ZZTEST SHOP 3",
       "cycle":"month","per_cycle":1,"currency":"EGP","amount":25.0,"monthly_cost":25.0,"account_id":"ZZTEST:0001",
       "first_charge":"2000-01-17","last_charge":"2000-01-17","next_renewal":"","status":"active","charges":1,"previous_price":""}]}'::jsonb)) = 'object')::int$q$, 'positive');
  perform pg_temp.chk('ingest wrote subscription zztest-sub-2', null, null,
    $q$select count(*) from subscriptions where id = 'zztest-sub-2'$q$, 'positive');

  -- I. rate RPCs (007), as the Mac sync calls them (anon + token)
  -- 049 #1: days before api_first_day (2024-03-02) are never listed; the rows stay pending
  perform pg_temp.chk('pending_fx_dates skips pending USD day 2000-01-20 (before api_first_day)', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real') where currency = 'USD' and day = '2000-01-20'$q$, 'zero');
  perform pg_temp.chk('pending_fx_dates skips pending EUR day 2000-01-20 (before api_first_day)', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real') where currency = 'EUR' and day = '2000-01-20'$q$, 'zero');
  perform pg_temp.chk('pending_fx_dates skips USD month target 2000-01-31 (before api_first_day)', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real') where currency = 'USD' and day = '2000-01-31'$q$, 'zero');
  perform pg_temp.chk('pending_fx_dates skips USD month target 2024-02-29 (before api_first_day)', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real') where currency = 'USD' and day = '2024-02-29'$q$, 'zero');
  perform pg_temp.chk('pending_fx_dates skips a foreign row on 2024-03-01', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real') where currency = 'ZZB' and day = '2024-03-01'$q$, 'zero');
  perform pg_temp.chk('skipped 2024-03-01 row stays rate_pending', null, null,
    $q$select count(*) from v_transactions where id = 'zztest-sms-b0301' and rate_pending$q$, 'positive');
  perform pg_temp.chk('pending_fx_dates lists a foreign row on 2024-03-02', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real') where currency = 'ZZB' and day = '2024-03-02'$q$, 'positive');
  -- 049 #13/#15: foreign flow rows are listed, declined rows are not
  perform pg_temp.chk('pending_fx_dates lists a pending foreign ATM (flow) row', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real') where currency = 'ZZF' and day = '2024-03-02'$q$, 'positive');
  perform pg_temp.chk('pending_fx_dates skips a declined foreign row', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real') where currency = 'ZZD'$q$, 'zero');
  perform pg_temp.chk('declined foreign row is not rate_pending', null, null,
    $q$select count(*) from v_transactions where id = 'zztest-sms-bdecl' and fx_rate is null and not rate_pending$q$, 'positive');
  perform pg_temp.chk('pending_fx_dates skips a month with a manual rate', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real') where currency = 'USD' and day between '2000-02-01' and '2000-02-29'$q$, 'zero');
  perform pg_temp.chk('anon pending_fx_dates wrong token raises', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-wrong')$q$, 'raises');
  perform pg_temp.chk('anon pending_fx_dates empty token raises', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('')$q$, 'raises');
  perform pg_temp.chk('anon set_fx_rates wrong token raises', 'anon', null,
    $q$select count(*) from (select public.set_fx_rates('{"token":"zztest-wrong","rates":[]}'::jsonb)) x$q$, 'raises');
  perform pg_temp.chk('anon set_fx_rates empty token raises', 'anon', null,
    $q$select count(*) from (select public.set_fx_rates('{"token":"","rates":[]}'::jsonb)) x$q$, 'raises');
  perform pg_temp.chk('set_fx_rates good item + USD rate below 1 raises', 'anon', null,
    $q$select count(*) from (select public.set_fx_rates('{"token":"zztest-token-not-real","rates":[{"currency":"USD","day":"2000-01-20","egp_per_unit":30},{"currency":"USD","day":"2000-01-20","egp_per_unit":0.5}]}'::jsonb)) x$q$, 'raises');
  perform pg_temp.chk('set_fx_rates USD rate above 1000 raises', 'anon', null,
    $q$select count(*) from (select public.set_fx_rates('{"token":"zztest-token-not-real","rates":[{"currency":"USD","day":"2000-01-20","egp_per_unit":1001}]}'::jsonb)) x$q$, 'raises');
  perform pg_temp.chk('set_fx_rates impossible date fails', 'anon', null,
    $q$select count(*) from (select public.set_fx_rates('{"token":"zztest-token-not-real","rates":[{"currency":"USD","day":"2000-02-30","egp_per_unit":30}]}'::jsonb)) x$q$, 'error');
  perform pg_temp.chk('set_fx_rates bad date format raises', 'anon', null,
    $q$select count(*) from (select public.set_fx_rates('{"token":"zztest-token-not-real","rates":[{"currency":"USD","day":"20-01-2000","egp_per_unit":30}]}'::jsonb)) x$q$, 'raises');
  perform pg_temp.chk('set_fx_rates future date raises', 'anon', null,
    $q$select count(*) from (select public.set_fx_rates('{"token":"zztest-token-not-real","rates":[{"currency":"USD","day":"2999-01-01","egp_per_unit":30}]}'::jsonb)) x$q$, 'raises');
  perform pg_temp.chk('set_fx_rates EGP item raises', 'anon', null,
    $q$select count(*) from (select public.set_fx_rates('{"token":"zztest-token-not-real","rates":[{"currency":"EGP","day":"2000-01-15","egp_per_unit":1}]}'::jsonb)) x$q$, 'raises');
  perform pg_temp.chk('anon set_fx_rates with token fills rows', 'anon', null,
    $q$select (public.set_fx_rates('{"token":"zztest-token-not-real","rates":[
       {"currency":"USD","day":"2000-01-20","egp_per_unit":30.5},
       {"currency":"USD","day":"2000-01-31","egp_per_unit":30.75},
       {"currency":"USD","day":"2000-02-29","egp_per_unit":31}]}'::jsonb)->>'rows_filled')::int$q$, 'positive');
  perform pg_temp.chk('set_fx_rates filled the pending USD row (api, amount_egp)', null, null,
    $q$select count(*) from transactions where id = 'zztest-sms-usd2' and fx_rate = 30.5 and fx_source = 'api' and amount_egp = 305$q$, 'positive');
  perform pg_temp.chk('set_fx_rates kept the manual row rate', null, null,
    $q$select count(*) from transactions where id = 'zztest-sms-usd1' and fx_rate = 50 and fx_source = 'manual'$q$, 'positive');
  perform pg_temp.chk('set_fx_rates (USD) left the EUR row pending', null, null,
    $q$select count(*) from transactions where id = 'zztest-sms-eur1' and fx_rate is null$q$, 'positive');
  perform pg_temp.chk('set_fx_rates never touched an EGP row', null, null,
    $q$select count(*) from transactions where id like 'zztest-%' and currency = 'EGP' and fx_rate is not null$q$, 'zero');
  perform pg_temp.chk('set_fx_rates upserted month-end rate as api', null, null,
    $q$select count(*) from fx_rates where currency = 'USD' and month = '2000-01-01' and source = 'api' and egp_per_unit = 30.75$q$, 'positive');
  perform pg_temp.chk('set_fx_rates did not upsert a mid-month day', null, null,
    $q$select count(*) from fx_rates where currency = 'USD' and month = '2000-01-01' and egp_per_unit = 30.5$q$, 'zero');
  perform pg_temp.chk('set_fx_rates kept the manual month', null, null,
    $q$select count(*) from fx_rates where currency = 'USD' and month = '2000-02-01' and source = 'manual' and egp_per_unit = 45$q$, 'positive');

  -- J. missing token row (008): everything token-gated raises, also with no token. Runs last.
  delete from private.config where key = 'ingest_token';
  perform pg_temp.chk('no token row: ingest without token raises', 'anon', null,
    $q$select (public.ingest('{"sms":[],"accounts":[],"tx":[]}'::jsonb)->>'tx_added')::int$q$, 'raises');
  perform pg_temp.chk('no token row: ingest with old token raises', 'anon', null,
    $q$select (public.ingest('{"token":"zztest-token-not-real","tx":[]}'::jsonb)->>'tx_added')::int$q$, 'raises');
  perform pg_temp.chk('no token row: merchant_categories(null) raises', 'anon', null,
    $q$select count(*) from public.merchant_categories(null)$q$, 'raises');
  perform pg_temp.chk('no token row: merchant_categories(old token) raises', 'anon', null,
    $q$select count(*) from public.merchant_categories('zztest-token-not-real')$q$, 'raises');
  perform pg_temp.chk('no token row: pending_fx_dates(null) raises', 'anon', null,
    $q$select count(*) from public.pending_fx_dates(null)$q$, 'raises');
  perform pg_temp.chk('no token row: pending_fx_dates(old token) raises', 'anon', null,
    $q$select count(*) from public.pending_fx_dates('zztest-token-not-real')$q$, 'raises');
  perform pg_temp.chk('no token row: set_fx_rates without token raises', 'anon', null,
    $q$select count(*) from (select public.set_fx_rates('{"rates":[]}'::jsonb)) x$q$, 'raises');
  perform pg_temp.chk('no token row: set_fx_rates(old token) raises', 'anon', null,
    $q$select count(*) from (select public.set_fx_rates('{"token":"zztest-token-not-real","rates":[]}'::jsonb)) x$q$, 'raises');
end $$;

-- ---------- 5. report ----------
select n, result, check_name, detail from rls_results order by n;

do $$
declare v_total int; v_fail int; v_report text;
begin
  select count(*), count(*) filter (where result <> 'PASS'),
         string_agg(format('%s %s %s', n, result, check_name)
                    || case when result <> 'PASS' then ' -- ' || detail else '' end, E'\n' order by n)
    into v_total, v_fail, v_report from rls_results;
  if v_total = 0 then
    raise exception 'RLS_CHECK: no checks ran';
  end if;
  if v_fail > 0 or current_setting('rls_check.always_report', true) = 'on' then
    raise exception E'RLS_CHECK REPORT: % of % PASS, % FAIL (transaction aborted, nothing saved)\n%\n%',
      v_total - v_fail, v_total, v_fail, current_setting('rls_check.applied', true), v_report;
  end if;
  raise notice 'RLS_CHECK: all % checks PASS (%)', v_total, current_setting('rls_check.applied', true);
end $$;

rollback;
