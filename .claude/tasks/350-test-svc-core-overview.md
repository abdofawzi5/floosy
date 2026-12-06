# 350 — Vitest tests for core utilities and overview calcs

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 346, 347
- **Can run in parallel with:** 343, 351

## Goal
Port the old `node --test` cases for tasks 346 and 347 to Vitest under the new test rules (split multi-assert tests).

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/tests/format.test.mjs, contrast.test.mjs, brand-search.test.mjs, combobox-render.test.mjs (pure parts), rank-list.test.mjs (pure parts), chart.test.mjs, overview-calc.test.mjs, breakdown-calc.test.mjs, charts-calc.test.mjs, forecast-calc.test.mjs, unusual-calc.test.mjs, cash-check-calc.test.mjs, misc-calc.test.mjs (parts for these modules)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Every scenario in the listed old tests has a Vitest equivalent next to its service; Result maps old test → new tests.
- [ ] Arabic normalisation, RTL-neutral number formatting and `largestRemainder` rounding edge cases covered.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.
- Deleting old tests (419).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Result (tester)
Status: done (one production bug reported, below).
Files (web/src/services/, next to code): format, textSearch, rank, chartScale, dates, color, contrast, brandSearch, overviewCalc, breakdownCalc, chartTrendCalc, chartCategoryCalc, heatmapCalc, leftTodayCalc, unusualCalc, feesCalc, cashCheckCalc `.test.ts`. About 300 tests, one `expect` each, no waits. Fixtures made up.
Old to new: format.test -> format.test; contrast.test -> contrast.test (tokens.css pairs, light+dark); brand-search.test (pure + fetch via `vi.stubGlobal`) -> brandSearch.test; combobox-render (toggleValue) -> textSearch.test (also normalize Arabic, optLabel, filterOptions, nextEnabled); rank-list (topWithOther) -> rank.test; chart.test (DOM `barChart`) -> not pure, left for component task, chartScale.test covers pure helpers; overview-calc + forecast-calc (steadyForecast, renewalsToCome, paceLine) -> overviewCalc.test; breakdown-calc -> breakdownCalc.test; charts-calc -> chartTrendCalc.test + chartCategoryCalc.test; unusual-calc -> unusualCalc.test; cash-check-calc -> cashCheckCalc.test; misc-calc heatmap + leftToday -> heatmapCalc.test + leftTodayCalc.test. Added: dates, color, feesCalc (no old test). Not ported: `selfCheck` (dropped in 347), dialog wiring in brand-search.test, sub-watch/review parts of misc-calc (other modules).
Dropped cases: old string inputs where the new types forbid them (`spent_egp: '10.5'`, `'abc'`, string `spend_amount`, `currency: 'USD'` on spending rows). No casts used.
Checked: typecheck, lint, build pass. `vitest run`: all mine pass. Not mine: `styleCache.test.ts` rtl case fails (other task).
Bug: `validDay('2026-13-01')` throws `RangeError: Invalid time value` (src/services/dates.ts:4; same in web/day-check.js). Kept as `test.fails` in dates.test.ts; flip to `test` when fixed.
