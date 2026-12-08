# 452 — Overview: daily Pace bars with day drill, 6-month drill, Load more on Where/Tag

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 450 (approved), 451
- **Can run in parallel with:** 453 (different files)

## Goal
Apply the approved design to the Overview cards using the 451 options.

## Context (read only these)
- docs/design/report-drill/DESIGN.md (items 2-5)
- web/src/services/overviewTrendView.ts (`paceView`) + overviewTrendView.test.ts
- web/src/features/overview/TrendChartCard.tsx (PaceCard, SixMonthCard), CategoryChartCard.tsx (WhereCard, TagCard, `otherRow`)
- web/src/services/reportParams.ts (`reportHash`), web/src/i18n/overviewCharts.ts
- web/src/features/overview/chartCards.test.tsx

## Acceptance criteria
- [ ] `paceView`: each day's bar value is that day's total; days after today get no bar; no forecast bars; `end` (month-end forecast) still computed for the subtitle; running total kept for the table. Unit tests in overviewTrendView.test.ts updated.
- [ ] Pace bar click / Enter and Pace table day rows open `reportHash({ from: D, to: D, cat: [], tag: [], merchant: [] })` with D = `YYYY-MM-DD`; only days the design marks clickable; the forecast table row is not clickable. The hash is built in a service, not in JSX.
- [ ] Pace subtitle, alt text and help text match the design (no "running" wording on bars); EN + AR in overviewCharts.ts.
- [ ] SixMonthCard bar and table row open `#transactions?month=YYYY-MM` for that month.
- [ ] WhereCard and TagCard: no "Other" row; first N rows, Load more per design; largest spend first; drill to transactions unchanged. `otherRow` removed if unused.
- [ ] chartCards.test.tsx covers: day bar click hash, month row click hash, Load more shows more rows (one expect each).
- [ ] `npm --prefix web run typecheck`, `lint`, `test` pass; `graphify update .` run.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- ShareCard, HeroCard forecast, the Report page, shared components (451).

## Result
Files: web/src/services/overviewTrendView.ts (+test: daily `that` bars, `future` flag replaces forecast bars, `paceDayHash`, `monthTxHash`), web/src/features/overview/TrendChartCard.tsx, CategoryChartCard.tsx (`otherRow` removed, RankList `page` 5/+5), chartCards.test.tsx (3 new tests), web/src/i18n/overviewCharts.ts (EN+AR).
Checked: typecheck, lint, test (1599) pass; graphify updated.
Notes: e2e specs not run (may assert old pace wording); no forecast bar, forecast stays in subtitle and a non-clickable table row.
