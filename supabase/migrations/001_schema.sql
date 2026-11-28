-- Personal finance database: bank SMS -> relational tables.
-- Category of a transaction is never stored twice: it is resolved through the
-- merchant (or a per-transaction override), so categorising a merchant once
-- re-labels its whole history and every future transaction instantly.

create table categories (
  id                 text primary key,
  name               text not null,
  type               text not null check (type in ('expense','cash','installment','transfer','income')),
  monthly_budget_egp numeric(14,2)
);

create table rules (
  id          bigint generated always as identity primary key,
  priority    int  not null default 1000,
  pattern     text not null,            -- case-insensitive substring; prefix 're:' for a regex
  category_id text not null references categories(id),
  note        text
);

create table accounts (
  id    text primary key,                -- e.g. 'CIB:4017'
  bank  text not null,
  type  text,                            -- credit card / debit card / account
  label text                             -- your own name for it
);

create table merchants (
  id              text primary key,      -- terminal descriptor from the SMS, e.g. 'FAWRYPF YUGI 3'
  display_name    text,
  category_id     text not null default 'uncategorised' references categories(id),
  category_source text not null default 'none' check (category_source in ('none','rule','manual')),
  notes           text,
  created_at      timestamptz not null default now()
);

create table raw_sms (
  id          text primary key,          -- Messages guid
  received_at timestamptz not null,
  sender      text not null,
  body        text,
  parsed      boolean not null default false
);

create table transactions (
  id                text primary key references raw_sms(id),
  occurred_at       timestamptz not null,
  bank              text not null,
  account_id        text references accounts(id),
  kind              text not null check (kind in ('charge','refund','declined','atm','xfer_out','xfer_in','salary','card_payment')),
  currency          char(3) not null,
  amount            numeric(14,2) not null,
  merchant_id       text references merchants(id),
  category_override text references categories(id),
  note              text
);
create index on transactions (occurred_at);
create index on transactions (merchant_id);
create index on transactions (account_id);

create table subscriptions (             -- rebuilt by every sync
  id            text primary key,
  merchant_id   text references merchants(id),
  cycle         text,
  per_cycle     int,
  currency      char(3),
  amount        numeric(14,2),
  monthly_cost  numeric(14,2),
  account_id    text references accounts(id),
  first_charge  date,
  last_charge   date,
  next_renewal  date,
  status        text,
  charges       int,
  previous_price numeric(14,2),
  updated_at    timestamptz not null default now()
);

-- ---------- categorisation ----------
create or replace function rule_category(merchant text) returns text
language sql stable set search_path = public as $$
  select coalesce((
    select category_id from rules
    where case when pattern like 're:%' then merchant ~* substr(pattern, 4)
               else position(upper(pattern) in upper(merchant)) > 0 end
    order by priority, id limit 1), 'uncategorised');
$$;

-- New merchant: categorise from rules. Category changed by hand: mark it manual.
create or replace function merchants_categorise() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if new.category_source <> 'manual' then
      new.category_id := rule_category(new.id);
      new.category_source := case when new.category_id = 'uncategorised' then 'none' else 'rule' end;
    end if;
  elsif new.category_id is distinct from old.category_id
        and new.category_source is not distinct from old.category_source
        and coalesce(current_setting('app.reapplying', true), '') <> 'on' then
    new.category_source := 'manual';
  end if;
  return new;
end $$;
create trigger merchants_categorise before insert or update on merchants
  for each row execute function merchants_categorise();

-- Rules changed: re-run them on every merchant you have not set by hand.
create or replace function reapply_rules() returns int
language plpgsql set search_path = public as $$
declare n int;
begin
  perform set_config('app.reapplying', 'on', true);
  with c as (select id, rule_category(id) as cat from merchants where category_source <> 'manual')
  update merchants m set category_id = c.cat,
         category_source = case when c.cat = 'uncategorised' then 'none' else 'rule' end
  from c where m.id = c.id and m.category_id is distinct from c.cat;
  get diagnostics n = row_count;
  perform set_config('app.reapplying', 'off', true);
  return n;
end $$;
create or replace function rules_changed() returns trigger
language plpgsql set search_path = public as $$
begin perform reapply_rules(); return null; end $$;
create trigger rules_changed after insert or update or delete on rules
  for each statement execute function rules_changed();

-- ---------- views (what an app reads) ----------
create view v_transactions with (security_invoker = true) as
select t.*,
       coalesce(t.category_override,
                case t.kind when 'atm' then 'cash' when 'xfer_out' then 'transfer_out'
                            when 'xfer_in' then 'transfer_in' when 'salary' then 'salary'
                            when 'card_payment' then 'card_repayment' end,
                m.category_id, 'uncategorised') as category_id,
       to_char(t.occurred_at at time zone 'Africa/Cairo', 'YYYY-MM') as month,
       case when t.kind in ('charge','atm') then t.amount when t.kind = 'refund' then -t.amount else 0 end as spend_amount
from transactions t left join merchants m on m.id = t.merchant_id;

create view v_spending with (security_invoker = true) as
select v.*, c.name as category_name, c.type as category_type
from v_transactions v join categories c on c.id = v.category_id
where v.spend_amount <> 0 and c.type in ('expense','cash','installment');

create view v_monthly_summary with (security_invoker = true) as
select month, category_id, category_name,
       sum(spend_amount) filter (where currency = 'EGP') as spent_egp,
       sum(spend_amount) filter (where currency = 'USD') as spent_usd,
       count(*) filter (where kind <> 'refund')          as tx_count
from v_spending group by month, category_id, category_name;

create view v_monthly_totals with (security_invoker = true) as
with s as (
  select month,
         sum(spend_amount) filter (where currency='EGP') spent_egp,
         sum(spend_amount) filter (where currency='USD') spent_usd,
         sum(spend_amount) filter (where currency='EGP' and category_id in ('subscriptions','dev_tools')) subscriptions_egp,
         sum(spend_amount) filter (where currency='EGP' and category_type='cash') cash_egp,
         sum(spend_amount) filter (where currency='EGP' and category_type='installment') installments_egp,
         count(*) filter (where kind <> 'refund') tx_count
  from v_spending group by month),
f as (
  select month,
         sum(amount) filter (where kind='xfer_out' and currency='EGP') transfers_out_egp,
         sum(amount) filter (where kind='xfer_in' and currency='EGP') transfers_in_egp,
         sum(amount) filter (where kind='salary') salary_egp,
         sum(amount) filter (where kind='card_payment') card_repayments_egp
  from v_transactions group by month)
select coalesce(s.month, f.month) as month, s.spent_egp, s.spent_usd, s.subscriptions_egp, s.cash_egp,
       s.installments_egp, f.transfers_out_egp, f.transfers_in_egp, f.salary_egp, f.card_repayments_egp, s.tx_count
from s full join f on f.month = s.month;

-- Your to-do list: merchants nobody has categorised yet, biggest first.
create view v_review with (security_invoker = true) as
select m.id as merchant_id, count(t.id) filter (where t.kind = 'charge') tx_count,
       coalesce(sum(case when t.kind='charge' then t.amount when t.kind='refund' then -t.amount end)
                filter (where t.currency='EGP'), 0) total_egp,
       max(t.occurred_at)::date last_seen,
       (select body from raw_sms r where r.id = max(t.id)) example_sms
from merchants m join transactions t on t.merchant_id = m.id
where m.category_id = 'uncategorised' and m.category_source <> 'manual'
group by m.id order by total_egp desc;

-- ---------- security: nothing is public ----------
alter table categories    enable row level security;
alter table rules         enable row level security;
alter table accounts      enable row level security;
alter table merchants     enable row level security;
alter table raw_sms       enable row level security;
alter table transactions  enable row level security;
alter table subscriptions enable row level security;

create schema private;
revoke all on schema private from public, anon, authenticated;
create table private.config (key text primary key, value text not null);

-- The Mac sync calls this one function with a shared secret; it is the only way in with the public key.
create or replace function ingest(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_sms int; n_tx int; n_m int;
begin
  if p->>'token' is distinct from (select value from private.config where key = 'ingest_token') then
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
revoke all on function ingest(jsonb) from public;
grant execute on function ingest(jsonb) to anon;

-- Sync reads current merchant categories (so subscriptions respect your manual choices).
create or replace function merchant_categories(token text) returns table (merchant_id text, category_id text)
language plpgsql security definer set search_path = public as $$
begin
  if token is distinct from (select value from private.config where key = 'ingest_token') then
    raise exception 'bad token';
  end if;
  return query select m.id, m.category_id from merchants m;
end $$;
revoke all on function merchant_categories(text) from public;
grant execute on function merchant_categories(text) to anon;
