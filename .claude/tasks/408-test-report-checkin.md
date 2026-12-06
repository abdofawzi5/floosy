# 408 — Tests for Report and Check-in

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 406, 407
- **Can run in parallel with:** 382, 388, 393, 398, 403, 414

## Goal
Vitest + Playwright tests for tasks 406–407.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/406-*.md, 407-*.md
- web/tests/report-calc.test.mjs, checkin-calc.test.mjs (old spec)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Playwright: report period change shows the new totals; check-in save updates the overview prompt without reload.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
