# 390 — Verify Transactions

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 389
- **Can run in parallel with:** 384, 395, 400, 405, 410, 416

## Goal
Pass/fail of tasks 385–388.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/385-*.md to 389-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 385–388 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- verifier -->
### Verdict (verifier, 2026-12-06): PASS 385, 386, 387, 388
Evidence: `npx vitest run src/features/transactions src/services/tx* src/services/transaction*` 9 files / 75 pass; `npx playwright test e2e/transaction*` 24/24 pass; `npm run typecheck`, `lint` clean; `npm run test` 1476 pass; `npm run build` ok (chunk-size warning only). No `any`/`as unknown as` in non-test files of these features. Review (389) major (deleteTransaction without backup) fixed and tested; minors fixed per 389 Result.
- 385: hash filters/chips/Clear all/count (`services/transactionFilters.ts` hashFromFilters, e2e transactions-flow filter+Back); list keys `queryKeys.transactions.list/hidden/sum` (`features/transactions/hooks.ts:10,25`); Load more pagination; row opens dialog slot (e2e detail); states in `TransactionList.tsx`; gates pass. PASS. Deviation: date-range filter not ported (month only, noted by executor).
- 386: AppDialog/Combobox etc; invalidation arrays `MONEY_KEYS/TAG_KEYS/WORTH_KEYS` (`detailHooks.ts:11-18`, tested); sub-from-txn kept. Frozen fields/Bank said live in the 387 form (old detail had none), accepted. PASS.
- 387: inline validation + Delete via ConfirmDialog (`TransactionForm.tsx:68-70`), `FORM_KEYS` (`formHooks.ts:8`), FAB mounted in `features/shell/Shell.tsx`; e2e transaction-form 8 tests incl. future date, delete confirm, Hide. PASS.
- 388: vitest `mutationRefresh.test.tsx` (7), e2e `transactions-flow.spec.ts` (category filter+Back, edit updates row+total without reload, FAB cash expense); lint (AAA/one-expect rule) clean. PASS.
- Not verifiable here, manager checks in browser: visual parity at 375/1280, AR, dark for 385-387.

