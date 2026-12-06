# 350 — Vitest tests for core utilities and overview calcs

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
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
