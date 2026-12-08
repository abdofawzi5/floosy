# 457 — Report: single-day list shows every transaction of the day

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 453 (done), review 455 finding "Single-day list shows spend rows only"
- **Can run in parallel with:** none

## Goal
When the Report range is one day (`from === to`), the "Transactions on {day}" card lists **every** transaction of that Cairo day (salary, transfers, declined, refunds, zero-amount rows included), newest first, with non-spend rows muted with their chip, as the approved design `docs/design/report-drill/DESIGN.md` (item 2) says. Owner chose this on 2026-12-08.

## Context (read only these)
- `web/src/services/reportData.ts` — `fetchReportRows` filters `.neq('spend_amount', 0)`; that is why non-spend rows never load.
- `web/src/services/reportCalc.ts` — `select()` drops rows failing `isSpending`; `newestFirst`.
- `web/src/services/reportView.ts` — `ReportModel.day` is built from the selected (spending) rows.
- `web/src/features/report/hooks.ts`, `ReportView.tsx`, `ReportBiggest.tsx` (already renders muted rows and kind chips via `x.spend` / `x.kind`).

## Approach (smallest change)
- Add a day-scoped fetch in `reportData.ts` (e.g. `fetchReportDayRows(day)`): same columns from `v_transactions`, **no** `neq('spend_amount', 0)`, limited to the day's month and the Cairo-day bounds of `occurred_at` (or filter by Cairo day in the service). Own TanStack query key in `queryKeys`, only enabled when `from === to`.
- Build `ReportModel.day` from those rows: Cairo day match plus the report's cat/tag/merchant filters, **without** `isSpending`; `spend` flag from `is_spend` (as the existing day items do). KPIs, charts and ranks stay on spending rows, unchanged.
- The count line counts every listed row.

## Acceptance criteria
- [ ] `#report?from=D&to=D` lists every transaction of day D (Cairo time), including a zero-amount declined row, a transfer and a salary/income row, newest first.
- [ ] Non-spend rows are muted and show their kind chip; spend rows look as today.
- [ ] Count line equals the number of listed rows.
- [ ] KPIs, category/tag charts and rank cards for a one-day range are unchanged (spending only).
- [ ] Ranges longer than one day are unchanged, and the extra day query does not run for them.
- [ ] Unit test for the day-list builder (one `expect` per test); e2e in `web/e2e/report-overview-drill.spec.ts` extended with a non-spend row in the fixture (made-up data only).
- [ ] Tests pass: `npm --prefix web run typecheck && npm --prefix web run lint && npm --prefix web run test && npm --prefix web run e2e`

## Out of scope
- Any database, view, RLS or migration change.
- A day filter on the Transactions page.

## Result
Files: `web/src/services/reportData.ts` (shared `fetchPaged`, new `fetchReportDayRows(month)`: no spend filter), `queryKeys.ts` (`report.dayRows`), `features/report/hooks.ts` (`useReportDayRows`, enabled only when from===to), `ReportView.tsx` (passes day rows), `services/reportView.ts` (`buildReport` takes optional `dayRaw`; `dayRowsOf` = Cairo day + cat/tag/merchant filters, no isSpending; USD via toUsd; `empty` false when day has rows), tests `reportView.test.ts` (+3), `e2e/fixtures/drill.ts` (declined + salary rows on day 4), `e2e/report-overview-drill.spec.ts` (count now 3, declined + salary tests).
Checked: typecheck, lint clean; vitest 1603/1603; e2e 260/260.
Notes: fetches the whole month (not just the day) and narrows in the service; the e2e mock ignores filters so it cannot prove the query is skipped for longer ranges (it is `enabled: from === to`). Until day rows load, the list shows the spending rows.

### Review (reviewer, 2026-12-08)
No critical, no major. Cairo month edges OK (v_transactions.month is Cairo-based; service narrows by cairoDayOf). Query enabled only for from===to.
Minor:
1. reportView.ts:~92 USD: toUsd drops day rows whose month has no rate, so day list shrinks vs EGP and no notice for non-spend rows (fix: for usd, keep rows unconverted-to-zero, or only drop spend rows; zero-amount rows need no rate).
2. ReportView.tsx:32 / reportView.ts:~122: until dayRows loads, list shows spend rows and `empty` is true if no spend rows (flash of empty state); dayRows error is silent. Fix: for a one-day range treat dayRows.isPending as loading, surface dayRows.error.
3. reportView.test.ts: no test for USD day rows, cat/tag/merchant filter on day rows, or month-edge (Cairo 00:30 on the 1st). Two day tests omit dayRaw.
4. reportData.ts: `base` const declared after fetchPaged that uses it; move above for readability.

### Review fixes (executor, 2026-12-08)
1. reportView.ts: USD day rows keep zero-spend rows; only non-zero rows go through toUsd.
2. ReportView.tsx: one-day range shows loading until day rows load; day-row error uses StateError with retry (refetches the failing query).
3. reportView.test.ts: day test now passes dayRaw; +3 tests (USD zero row, cat filter, tag filter).
4. reportData.ts: `base` moved above `fetchPaged`.
Checked: typecheck, lint clean; vitest 1606/1606; e2e see WORKLOG.
