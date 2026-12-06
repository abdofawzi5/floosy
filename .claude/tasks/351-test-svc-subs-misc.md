# 351 — Vitest tests for subscription, review and misc calcs

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 348, 349
- **Can run in parallel with:** 343, 350

## Goal
Port the old `node --test` cases for tasks 348 and 349 to Vitest under the new test rules.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/tests/sub-links-calc.test.mjs, sub-summary-calc.test.mjs, sub-amount-suggest-calc.test.mjs, review-missing-calc.test.mjs, review-suggest-calc.test.mjs, accounts-calc.test.mjs, merchants-calc.test.mjs, report-calc.test.mjs, checkin-calc.test.mjs, tag-range-calc.test.mjs, edit-calc.test.mjs, misc-calc.test.mjs (remaining parts)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Every scenario in the listed old tests has a Vitest equivalent; Result maps old test → new tests.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
