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
