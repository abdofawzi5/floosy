# 369 — Component tests B (feedback, layout, table/tabs, atoms, lists, charts, pickers)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 361, 362, 363, 364, 365, 366, 367
- **Can run in parallel with:** 368

## Goal
Vitest + Testing Library tests for tasks 361–367.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/361-*.md to 367-*.md
- web/tests/rank-list.test.mjs, chart.test.mjs, shared-components.test.mjs, subscription-charges.test.mjs (old behaviour spec)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Each component: renders from props, each state (loading/empty/error/stale), callbacks, a11y names, RTL render; `Money` keeps `dir="ltr"`; `Toast` uses `role="status"`.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
