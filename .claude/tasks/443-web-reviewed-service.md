# 443 — Web: reviewed field, mark/unmark service, lock error, shared UI pieces

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 441 (migration applied, error code in its Result), 442 (approved)
- **Can run in parallel with:** none

## Goal
The data layer the two screens need: `reviewed` on transaction types, one service to set it, one hook per query, the lock error turned into a friendly message, and any shared component change the approved design asks for.

## Context (read only these)
- `.claude/tasks/441-*.md` Result (exact error code/message), `docs/design/reviewed-flag/DESIGN.md`
- web/src/types/database.ts, web/src/types/domain.ts
- web/src/services/txDetailData.ts (`fetchTxDetail`, reads v_transactions), txDetailCalc.ts (`parseDetailId` keeps colons in `manual:<uuid>`), transactionsData.ts
- web/src/services/queryKeys (find with `graphify query "queryKeys"`), web/src/features/transactions/detailHooks.ts (WORTH_KEYS pattern), mutationRefresh.test.tsx
- web/src/services/supabase.ts and the existing error-to-toast path (find with `graphify query "mutation error toast"`)

## Acceptance criteria
- [ ] `reviewed: boolean` on the v_transactions/transactions types and on whatever `fetchTxDetail` and the list map return.
- [ ] One service function `setReviewed(id, reviewed)`: updates `transactions.reviewed` for that id only, using the id as given (manual ids `manual:<uuid>` keep the colon; no parsing that splits on `:`).
- [ ] One query for unreviewed transactions (from v_transactions, `reviewed = false`, newest first, page limit per design) and its hook in features/review; one mutation hook for mark/unmark that invalidates only the affected keys (that transaction's detail, transactions list, review unreviewed list, and nothing else), tested like mutationRefresh.test.tsx.
- [ ] One helper that recognises the DB lock error (by the code from 441) and returns the i18n lock message; the existing mutation error path uses it, so every screen that writes a transaction shows that message instead of a generic error.
- [ ] Shared component options the design names (e.g. a `disabled` / `reviewed` option on an existing component) added in `web/src/components/`, with no screen-specific text or logic.
- [ ] Unit tests (AAA, one expect, no waits, made-up data): setReviewed with a `manual:` id, the unreviewed query filter, the key invalidation, the error helper.
- [ ] `npm --prefix web run typecheck`, `lint`, `test` pass (the 6 known failures in the CSP check and IconPicker in Pickers.test.tsx do not count).
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Screen changes (444, 445). Bulk mark.

## Result
Done. Files: types/database.ts (reviewed on transactions + v_transactions), services/{txDetailData (setReviewed), reviewData (fetchUnreviewed), reviewedLock (+test), reviewedData.test, queryKeys (review.unreviewed), queryClient (global MutationCache onError shows lock toast), transactionRow/transactionsData (reviewed on TxItem and list cols)}, features/review/hooks.ts (useUnreviewed, useSetReviewed, REVIEWED_KEYS), i18n/txDetail.ts (lock_toast EN/AR), components Chip/TagChip/TagToggles/RatingToggle/Combobox (`disabled`), mutationRefresh.test.tsx.
Checks: typecheck, lint clean; vitest 1561/1561 pass.
Note for 444/445: the global toast fires first; a screen's own generic onError toast replaces it, so screens that write transactions must skip their generic toast when isReviewedLock(e). The toast message check is by message text (unwrap drops code/hint). Other 442 strings (marked, unrev, lock_t...) not added yet.
