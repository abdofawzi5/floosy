# 388 — Tests for Transactions (components, hooks, flows)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 387
- **Can run in parallel with:** 382, 393, 398, 403, 408, 414

## Goal
Vitest + Playwright tests for tasks 385–387.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/385-*.md to 387-*.md
- web/tests/edit-calc.test.mjs, txn-create-subscription.test.mjs (old spec)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Vitest: filters ↔ hash, detail dialog frozen fields, validation messages, each mutation invalidates exactly its listed keys.
- [ ] Playwright: filter by category and back restores filters; edit a category and the row and month total update without a page reload; add a cash expense via FAB and it appears in the list.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
