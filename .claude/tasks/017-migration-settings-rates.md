# 017 — Migration 006: default currency setting, monthly fx_rates, v_month_rates

- **Role:** executor
- **Complexity:** normal   → model: sonnet (small owner tables with RLS; never below sonnet)
- **Status:** done (not applied)
- **Depends on:** 015 (uses its `v_monthly_totals`)
- **Can run in parallel with:** 016, 023, 024, 045, 047 (different files; 006 does not use anything from 005)

## Goal
Write `supabase/migrations/006_settings_fx_rates.sql`: a one-row owner settings table with the default display currency, a monthly USD rate table, and a view that gives each month the rate to use and whether it is an estimate. Do not apply it.

## Context (read only these)
- `supabase/migrations/003_owner_rls.sql`, `004_cash_usd.sql` (from 015)
- `docs/design/dashboard/DESIGN.md` → "Settings (014)" item 2, "Data and token changes needed" items 16–17

## Design (decided by planner)
- `settings (id boolean primary key default true check (id), default_currency text not null default 'EGP' check (default_currency in ('EGP','USD')), updated_at timestamptz not null default now())`. Insert the single row in the migration. Grants: select, `update (default_currency)`. Owner select and update policies. No insert or delete.
- `fx_rates (currency char(3) not null check (currency = 'USD'), month date not null check (month = date_trunc('month', month)::date), egp_per_unit numeric(18,8) not null check (egp_per_unit > 0), source text not null check (source in ('api','manual')), updated_at timestamptz not null default now(), primary key (currency, month))`. Grants: select, `insert (currency, month, egp_per_unit, source)`, `update (egp_per_unit, source)`. Owner policies for these. No delete (the design has Add and Edit only).
- `v_month_rates` (`security_invoker = true`, grant select): one row per `month` in `v_monthly_totals` (text `YYYY-MM`): `egp_per_usd`, `rate_month` (the month the rate came from), `estimated boolean` (`rate_month <> month`). It uses the month's own USD rate, else the latest earlier month, else nulls (cannot show in USD). User confirmed 2026-11-28.
- Conversion stays in the app: display = EGP value / `egp_per_usd` for that month. Budgets (EGP) convert the same way. Only Overview converts (user confirmed 2026-11-28).
- Monthly rates are filled by the Mac sync (043, 044) with `source = 'api'`; a `manual` row is never overwritten.

## Acceptance criteria
- [ ] New file `supabase/migrations/006_settings_fx_rates.sql`; 001–005 unchanged.
- [ ] RLS on both tables, explicit grants, owner-only policies, nothing for anon, no delete grants.
- [ ] `v_month_rates` gives: own rate (estimated false), earlier rate (estimated true), no earlier rate (nulls). Show this by reasoning or a rolled-back run, recorded in Result.
- [ ] Not applied (same rolled-back self-run rule as 015).

## Out of scope
- Fetching rates (043, 044). Web code.

## Result
<!-- Filled by the agent when done. -->

**Status: done (file written, not applied).** File: `supabase/migrations/006_settings_fx_rates.sql`. 001-005 untouched (005 is another agent's).
- Choices beyond the task: `fx_rates.currency` check is `^[A-Z]{3}$ and <> 'EGP'` (not `= 'USD'`) so any foreign currency works (043 note); `v_month_rates` still reads USD only (as specified); `touch_updated_at()` trigger (no grant on `updated_at`, so the trigger keeps it current; revoked from all roles); `rate_month` is text `YYYY-MM`.
- RLS/grants: RLS on both, owner-only policies via `is_owner()`, nothing for anon, no delete grant/policy, no insert on settings (single row inserted by the migration).
- `v_month_rates` by reasoning only: own USD row gives `rate_month = month`, estimated false; none for the month but earlier gives latest earlier, estimated true; none earlier gives lateral miss, so nulls (estimated null). Needs live check in 018/021 (also that the view lists months from `v_monthly_totals`, which needs 004 applied).
- Not applied; no live DB touched.
