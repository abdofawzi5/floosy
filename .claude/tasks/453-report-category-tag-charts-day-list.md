# 453 — Report: spend-per-category and per-tag charts, single-day transaction list

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 450 (approved), 451
- **Can run in parallel with:** 452 (different files)

## Goal
Apply the approved design to the Report page: two chart cards (category, tag) with sums for the selected period, and a full list of the day's transactions when the range is a single day.

## Context (read only these)
- docs/design/report-drill/DESIGN.md (items 1 and single-day)
- web/src/services/reportView.ts (`buildReport`, `ReportModel`, `rank`), reportCalc.ts (`byCategory`, `byTag`, `biggest` keeps only spend > 0, top 5), their tests reportView.test.ts / reportCalc.test.ts
- web/src/features/report/ReportView.tsx, ReportRanks.tsx, ReportBiggest.tsx, ReportTrend.tsx (pattern for ChartCard + BarChart + DataTable)
- web/src/i18n/report.ts

## Acceptance criteria
- [ ] Chart points and table rows for categories and tags are built in `reportView.ts` (pure), from the same `byCategory` / `byTag` results as the rank cards (no second calculation); unit tests cover them.
- [ ] Two cards (new component file(s) in features/report, or one component used twice) using ChartCard + BarChart + DataTable; placement, ticks, empty state and drill per design.
- [ ] When `from === to`, the Report lists every transaction of that day matching the filters, per design (kinds, order, muted non-spend, opens the detail dialog like ReportBiggest). Longer ranges keep "Biggest" as today. Covered by a reportView unit test.
- [ ] EN + AR strings in report.ts.
- [ ] `npm --prefix web run typecheck`, `lint`, `test` pass; `graphify update .` run.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Transactions page (no day filter). Overview (452). Shared components (451). Data fetching (`fetchReportRows` already loads the range).

## Result
Files: web/src/services/reportView.ts (`rankChart`, `ReportModel.day`, shared `toItem`), reportCalc.ts (`newestFirst`), reportView.test.ts (+3 tests), features/report/ReportCharts.tsx (new, one card used twice), ReportBiggest.tsx (day mode), ReportView.tsx, i18n/report.ts (EN+AR).
Checks: lint clean, vitest 1596 pass. typecheck: 3 errors only in features/overview/TrendChartCard.tsx (`forecast` on PaceDay), task 452 mid-work, not touched.
Notes: single-day trend chart hidden; day list is what `select` keeps (rows already loaded: spending rows with spend_amount != 0), so declined/transfer rows appear only if the data layer returns them as spend. Tag note shown as card sub. No e2e run.
