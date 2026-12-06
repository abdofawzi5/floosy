# 347 — Port overview and insight calculations

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
