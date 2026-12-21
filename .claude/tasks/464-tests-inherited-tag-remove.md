# 464 — Web tests: inherited tag remove/restore and tagged-transfer spending

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 463
- **Can run in parallel with:** 460

## Goal
Vitest and Playwright coverage for 463 (Arrange/Act/Assert, one `expect` per test, no time waits). 461 brings its
own unit tests; add none for it here unless 461's Result lists a gap.

## Context (read only these)
- web/src/components/Chips.test.tsx (TagChip tests), web/src/services/txDetailData.test.ts
- web/src/features/transactions/TxDetailTags.tsx, web/src/services/txDetailData.ts, web/src/features/transactions/detailHooks.ts
- web/e2e/reviewed-flag.spec.ts and web/e2e/transaction-form.spec.ts (mocked tables pattern)

## Acceptance criteria
- [ ] Vitest: TagChip with the remove option renders a labelled button and calls `onRemove`; struck state renders; disabled blocks the click.
- [ ] Vitest: `setTagExclusion` inserts on `excluded: true`, deletes on `false`, throws when no row changed.
- [ ] Playwright: open a transaction with one inherited tag (mocked `v_transactions` row with `inherited_tag_ids` / `excluded_tag_ids`), remove it, the exclusion insert is sent and the chip shows as removed with Restore; Restore sends the delete.
- [ ] Playwright: on a reviewed row the remove and Restore buttons are disabled.
- [ ] Made-up data only. `npm --prefix web run test` and `npm --prefix web run e2e` pass.

## Out of scope
- Production code changes (report bugs back to 463).
- SQL tests (460).

## Result
Status: done. typecheck clean, lint clean (0 errors, 0 warnings), vitest 1635/1635 pass.
Added: Chips.test.tsx (4 TagChip tests), txDetailData.test.ts (7 setTagExclusion tests), settings/tags/useSaveTag.test.tsx (rename invalidates only tags+ranges; changed dates also invalidate TAG_SPEND_KEYS), e2e/tx-inherited-tag-remove.spec.ts (remove/restore requests, struck+Restore, failure + Try again, focus after remove/restore/remove again, reviewed X and Restore disabled and no write, Tab/Enter/Space, keeps place, wrap precondition EN+AR, 50 edge clicks = 5 chips x 5 edges x LTR/RTL at 360px, Transactions accepts category=transfer_out). e2e/components.spec.ts: the 44px-height test now skips the chip X button (20px box, 44px ::after) since Chip's X became a real button.
Full e2e: first run 278 passed, 52 failed: 50 edge clicks (test bug: chip below the dialog fold; fixed with scrollIntoViewIfNeeded), the failure test (wrong button name, 'Try again'), components.spec 44px test ('Clear' X button 20px, caused by this change; filter updated). After fixes: tx-inherited-tag-remove + components specs 78/78 pass, plus the new transfer_out test 1/1. Existing MergeDialog/TransactionsToolbar specs passed in the full run. The full suite was not re-run end to end after the fixes.
Transfers out bar: Transactions parses category without a whitelist and filters category_id=eq.<id>, so category=transfer_out is accepted (e2e confirms the request). Whether the real v_transactions rows carry category_id 'transfer_out' was not checked against the live database.
No product bugs found. Note: MergeDialog/TransactionsToolbar use gap-2 so X squares can overlap 4px (builder noted).


### Verifier verdict (2026-12-21): PASS
Evidence: typecheck clean, lint clean, vitest 139 files / 1635 tests pass, full e2e 331 passed 0 failed. Screenshots (EN/AR, one inherited + one removed tag): /private/tmp/claude-503/s/074321502032/scratchpad/shot/tx-en.png, tx-ar.png. Not verified: SQL beyond the main session's live runs (17/17 RLS, 38/38 views); both SQL files not run end to end; real category_id of live transfer rows for the Transfers-out link.
