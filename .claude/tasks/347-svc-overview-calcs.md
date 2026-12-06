# 347 — Port overview and insight calculations

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 338, 340
- **Can run in parallel with:** 341, 342, 346, 348, 349

## Goal
Port the overview calc modules to typed pure services.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/overview-calc.js, breakdown-calc.js, chart-category-calc.js, chart-trend-calc.js, heatmap-calc.js, left-today-calc.js, unusual-calc.js, fees-calc.js, cash-check-calc.js

## Acceptance criteria
- [ ] One file per old module under `src/services/` (`overviewCalc.ts`, `breakdownCalc.ts`, `chartCategoryCalc.ts`, `chartTrendCalc.ts`, `heatmapCalc.ts`, `leftTodayCalc.ts`, `unusualCalc.ts`, `feesCalc.ts`, `cashCheckCalc.ts`), inputs and outputs typed with `src/types/domain.ts`.
- [ ] Same results as the old functions for the same inputs; differences listed in Result.
- [ ] No DOM, React or Supabase imports.
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (350).

## Result
Added 9 files in `web/src/services/`: overviewCalc, breakdownCalc, chartCategoryCalc, chartTrendCalc, heatmapCalc, leftTodayCalc, unusualCalc, feesCalc, cashCheckCalc (.ts). Imports `format.ts` (346), `subLinksCalc`/`subSummaryCalc` (348). typecheck, lint, test, build all pass.
Differences from old: selfChecks dropped (tests are 350). `totals().pending` keeps only numeric entries (validated at the boundary). `feeMonths` builds new month objects instead of mutating. `chartCategoryCalc.ranked` takes a local row shape because domain.ts has no v_monthly_summary type. `fees`/`unusual` use `prevMonth` from format.ts. `cashCheck` types require `id` on withdrawals only. No behaviour change otherwise.

Fixed after 353: services now use domain.ts types (MonthlySummary, TagRange, Category/Transaction/Subscription picks); typecheck, services tests, eslint green.
