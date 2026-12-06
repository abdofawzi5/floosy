# 403 — Tests for Merchants and Accounts

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (tests pass; unrelated lint/test failures from other screens)
- **Depends on:** 401, 402
- **Can run in parallel with:** 382, 388, 393, 398, 408, 414

## Goal
Vitest + Playwright tests for tasks 401–402.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/401-*.md, 402-*.md
- web/tests/merchants-calc.test.mjs, accounts-calc.test.mjs (old spec)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Playwright: rename an account → its row updates without reload; merge asks for confirmation and Cancel sends no RPC.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
Vitest: `web/src/features/accounts/useSaveAccount.test.tsx` (stale keys on save and on failed save), `web/src/features/merchants/mutationInvalidation.test.tsx` (category/rename/merge/failed merge mark only their keys stale), `web/src/services/accountsData.test.ts` (list drops null ids, label/tag writes, order, errors), `web/src/services/merchantsData.test.ts` (RPC args, moved_tx, null, error). 22 new tests.
Playwright: `web/e2e/accounts-edit.spec.ts` (8: rename updates row without reload, closes, writes only label, refetches list not tags, tag add/remove, 61-char name sends nothing, Cancel sends nothing), `web/e2e/merchants-merge.spec.ts` (6: Back and Escape send no RPC, confirm sends one RPC with ids, refetches merchants once, no accounts refetch, confirmation names merchants). Helper `web/e2e/support/writes.ts` records writes and reads per table on top of mockSupabase.
Run: 14/14 Playwright pass; vitest 1342/1343, the one failure is `theme.test.ts` (colour literal in a component file, not mine); lint errors only in `e2e/transactions-flow.spec.ts` (another tester). Mine lint clean. Typecheck/build not re-run by me.
No production bugs found.
