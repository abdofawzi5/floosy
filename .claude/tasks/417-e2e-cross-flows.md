# 417 — Cross-feature Playwright flows and full-app walk

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (tested)
- **Depends on:** 384, 390, 395, 400, 405, 410, 416
- **Can run in parallel with:** none

## Goal
End-to-end flows that cross features, run on the complete new app.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/e2e/ (harness from 375)

## Acceptance criteria
- [x] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [x] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [x] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [x] Flow: edit one transaction's category → the transactions row, the overview KPI and the category chart update; cards whose keys are not affected send no new request.
- [x] Flow: add a cash expense from the FAB on Overview → spent total changes and the row appears in Transactions.
- [x] Flow: every route opens in EN-light and AR-dark with no console error and no CSP violation.
- [x] Flow: sign out returns to login and the next sign-in shows no previous data from the cache.
- [x] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [x] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
Added `web/e2e/cross-feature.spec.ts` (10 tests), `web/e2e/route-walk.spec.ts` (18 tests: 9 routes x EN-light / AR-dark) and `web/e2e/fixtures/crossFeature.ts` (Overview views derived from the same live rows as the Transactions backend). `openWithBackend` in `fixtures/transactionsFlow.ts` got an optional `before(rows)` hook (existing callers unchanged) and exports `Row`.
Covered: category edit updates row chip, hero spent, category chart, and sends no request for categories/settings/v_month_rates; FAB add on a 412px phone (spent total + row in Transactions); desktop sidebar add button; FAB hidden on desktop; sign-out returns to login and a re-sign-in (BroadcastChannel SIGNED_IN, no reload) shows Loading with the old row absent while the read is held; route walk has no console error, pageerror or securitypolicyviolation.
CSP: the preview server sends no CSP, so the walk loads `/next` through the real `middleware` (as csp.spec.ts does), which sets the nonce CSP; violations are caught via `securitypolicyviolation` events and console errors.
Pass: typecheck, lint, vitest, build, e2e (199 passed). No production bugs found.

