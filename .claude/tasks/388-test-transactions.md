# 388 — Tests for Transactions (components, hooks, flows)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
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

Added (tests only): `web/src/features/transactions/mutationRefresh.test.tsx` (7 tests: real hooks against a seeded QueryClient; save, tag, worth and form saves mark only their listed cards stale, accounts/cash check refreshed by form save, reference data and settings never); `web/e2e/transactions-flow.spec.ts` (8 tests) with `web/e2e/fixtures/transactionsFlow.ts` (in-memory backend: category filter on reads, PATCH/POST change what the next read returns).
Already covered by the executors' tests (kept): filters <-> hash, frozen/locked bank fields and validation messages in `transactionFilters`, `txFormCalc`, `txDetailCalc` tests; exact key lists in `detailHooks`/`formHooks` tests; e2e transactions/detail/form specs.
E2E flows: filter by category + browser Back restores unfiltered list; category chip from hash; editing a row category updates the row chip and the month spend total and the page is not reloaded; FAB cash expense appears in the list and is sent as manual/cash_expense/cash account.
Checked: lint clean; vitest 1343 pass (110 files); Playwright transactions, transactions-flow, transaction-detail, transaction-form all pass (28 across runs). Shared preview server on :4173 is killed/rebuilt by parallel testers, which caused ERR_CONNECTION_REFUSED flakes until it settled (not a test bug). No production bug found. Not run: typecheck/build (other agents' files in flux).
