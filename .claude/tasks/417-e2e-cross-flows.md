# 417 — Cross-feature Playwright flows and full-app walk

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 384, 390, 395, 400, 405, 410, 416
- **Can run in parallel with:** none

## Goal
End-to-end flows that cross features, run on the complete new app.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/e2e/ (harness from 375)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Flow: edit one transaction's category → the transactions row, the overview KPI and the category chart update; cards whose keys are not affected send no new request.
- [ ] Flow: add a cash expense from the FAB on Overview → spent total changes and the row appears in Transactions.
- [ ] Flow: every route opens in EN-light and AR-dark with no console error and no CSP violation.
- [ ] Flow: sign out returns to login and the next sign-in shows no previous data from the cache.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
