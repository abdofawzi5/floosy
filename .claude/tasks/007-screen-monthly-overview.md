# 007 — Screen: monthly overview

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** superseded by 028, 029, 030 (2026-11-28; planned against the old design 004, re-planned against the approved 013/014 design)
- **Depends on:** 005
- **Can run in parallel with:** 006, 008, 009

## Goal
For a chosen month (default: current Cairo month): spend vs budget per category, income/expense/net vs last month, and a month-end forecast.

## Files
- `web/screens/overview.js`
- `web/screens/overview-calc.js` (pure functions, no DOM, no imports from `api.js`; tested in 010)

## Context (read only these)
- `docs/design/dashboard/README.md` (overview section), prototype
- `web/api.js`, `web/app.js` (contract only)
- `supabase/migrations/001_schema.sql` → `v_monthly_summary`, `v_monthly_totals`, `categories`

## Definitions (decided by planner; EGP only, USD shown as one extra line)
- Per category: `v_monthly_summary.spent_egp` joined to `categories` (`monthly_budget_egp`, `type`). Show only `type in ('expense','installment')`. Cash, transfer and income types are excluded (v_spending already drops transfer/income; cash is filtered here).
- Expense = `spent_egp - coalesce(cash_egp,0)` from `v_monthly_totals`.
- Income = `coalesce(salary_egp,0)` (salary only, user decision). Show `transfers_in_egp` as a separate "Transfers in" line, not counted in income or net. Net = income - expense. Each with delta vs previous month.
- Forecast (current month only) = expense so far / days elapsed (Cairo date) × days in month. Past months: no forecast.

## Acceptance criteria
- [ ] `overview-calc.js` exports pure `monthTotals(row)`, `delta(cur, prev)`, `forecast(spent, dayOfMonth, daysInMonth)`, `prevMonth('YYYY-MM')` (Jan → previous Dec).
- [ ] Over-budget categories visibly flagged; categories with no budget show spend only.
- [ ] Month with no data shows the empty state, not an error.
- [ ] Numbers match a hand SQL query on `v_monthly_totals` for one month (record pass/fail only in Result, never the real amounts).
- [ ] Only the two files above changed.

## Out of scope
- Editing budgets, charts library, multi-currency conversion.

## Result
<!-- Filled by the agent when done. -->
