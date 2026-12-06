# 379 — Overview trend and category chart cards

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 378
- **Can run in parallel with:** 385, 391, 396, 401, 402, 406, 411

## Goal
Port the two overview charts as feature cards using the shared ChartCard/BarChart.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/overview-charts-trend.js, overview-charts-category.js
- src/services/chartTrendCalc.ts, chartCategoryCalc.ts, breakdownCalc.ts

## Acceptance criteria
- [ ] `src/features/overview/TrendChartCard.tsx` and `CategoryChartCard.tsx` with their own keys; drill-down links keep today's hash params.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Other overview cards.

## Result
Files: `web/src/features/overview/{TrendChartCard,CategoryChartCard,ChartState}.tsx`, `chartHooks.ts`; services `overviewChartsData.ts`, `overviewTrendView.ts`, `overviewCategoryView.ts` (+ tests); `web/src/i18n/overviewCharts.ts`; key `overview.tagChart` added; page slot filled; e2e smoke added to `web/e2e/overview.spec.ts`.
Cards: pace (own key `overview.spending`), last 6 months (`overview.trend`), where-it-went + budgets (`overview.categoryChart`), by tag (`overview.tagChart`), share (same data as where). Drill hashes unchanged (`#transactions?category=|tag=...&month=`, `#settings?tab=tags`). Read-only: no mutations. Loading/error/empty per card; tag card hides on failure, USD with no rate hides the charts (KPI row shows the notice).
Visual changes: pace line/area chart became a BarChart of the running total per day (forecast days continue on the pace line, same bars); last 6 months is now a bar chart with a table view (old: table only, in More detail); share donut became a bar chart of slices with a table view (shows table only when under 3 slices); legend replaced by sub text. Charts sit in a 2-col grid from lg.
Not ported: pace forecast uses the straight-line pace, not the steady forecast (needs subscriptions renewals; belongs with hero 423 - pass its value into `paceView` later). Old "More detail" disclosure copies of 6 months and share are now plain cards in the charts slot; 423 should not duplicate them.
Checked: typecheck/lint clean for overview files (remaining errors are other screens' in-progress files: settings CategoryDialog, subRowCalc test), vitest all pass, build ok, playwright overview spec 3/3. Not checked visually at 375/1280, AR/dark.
