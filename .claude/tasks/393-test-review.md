# 393 — Tests for Review (components, hooks, flow)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 392
- **Can run in parallel with:** 382, 388, 398, 403, 408, 414

## Goal
Vitest + Playwright tests for tasks 391–392.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/391-*.md, 392-*.md
- web/tests/review-*.test.mjs, sub-amount-suggest.test.mjs (old spec)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Playwright: categorise one review item → it leaves the list and the badge count drops, other cards are not refetched (mocked request counts).
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
