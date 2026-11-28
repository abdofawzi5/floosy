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
