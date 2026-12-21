# 463 — Build: remove and restore an inherited tag (transaction dialog)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 459 (table and `excluded_tag_ids` type; 037 applied by the main session before e2e/manual check), 462 (owner-approved design)
- **Can run in parallel with:** 460, 461 (different files)

## Goal
Build the approved design from `docs/design/inherited-tag-remove/`: each inherited tag chip in TxDetailTags gets a
remove button; excluded tags (`row.excluded_tag_ids`) stay listed, struck through, with Restore. Disabled when the
row is reviewed, like the hand-tag toggles.

## Context (read only these)
- docs/design/inherited-tag-remove/DESIGN.md (approved)
- web/src/features/transactions/TxDetailTags.tsx, web/src/components/TagChip.tsx, web/src/components/Chip.tsx
- web/src/services/txDetailData.ts (setTransactionTag), web/src/features/transactions/detailHooks.ts (useToggleTag, TAG_KEYS)
- web/src/i18n/txDetail.ts, web/src/services/reviewedLock.ts

## Plan
1. TagChip: add the option(s) named in the design (e.g. `onRemove`, `removeLabel`, `struck`); pass through to Chip if
   Chip needs one. No fork, no screen text in the component. Existing callers (TagToggles, AccountRow, demos) unchanged.
2. Service `setTagExclusion({ id, tagId, excluded })` in txDetailData.ts: insert or delete one
   `transaction_tag_exclusions` row, same shape and `changed()` check as setTransactionTag.
3. Hook `useExcludeTag = () => useInvalidating(setTagExclusion, TAG_KEYS)` in detailHooks.ts (corrected after review: a tag can flip is_spend, so TAG_KEYS is now TAG_SPEND_KEYS in services/queryKeys.ts: transactions, overview, report, review, accounts, merchants, usd).
4. TxDetailTags: inherited list = `inherited_tag_ids` (normal chip + remove) then `excluded_tag_ids` (struck chip +
   Restore). Pending guard and status messages like `change()`; reviewed-lock errors handled with `isReviewedLock`.
   `disabled` prop disables both actions. Update the component's doc comment.
5. i18n: en + ar strings from DESIGN.md in web/src/i18n/txDetail.ts.

## Acceptance criteria
- [ ] Clicking remove on an inherited chip inserts one exclusion row; the chip moves to the struck list with Restore after refetch.
- [ ] Restore deletes the exclusion row; the chip returns to the normal inherited list.
- [ ] Both actions are disabled when the transaction is reviewed; a reviewed-lock error shows no generic failure text.
- [ ] Only the TAG_KEYS queries (TAG_SPEND_KEYS) are invalidated (no page reload, no wider invalidation).
- [ ] TagChip gains options only; no new chip component; other TagChip callers unchanged and their tests pass.
- [ ] en and ar strings added; no hard-coded text in components.
- [ ] `npm --prefix web run typecheck`, `lint`, `test` pass.

## Out of scope
- Tests beyond keeping existing ones green (task 464). Migration and SQL. MCP server. Undo after deleting a manual row (exclusions are not restored; known limit in 037).

## Result
Files: web/src/components/Chip.tsx (`struck` option), TagChip.tsx (`onRemove`, `removeLabel`, `struck` passthrough), services/txDetailData.ts (`setTagExclusion`), features/transactions/detailHooks.ts (`useExcludeTag`, TAG_KEYS), TxDetailTags.tsx (X on inherited chips, struck chips + Restore button, help text, saving text, error Notice with retry, focus kept on swap), i18n/txDetail.ts (en + ar).
Checked: typecheck, lint, test (1616) green. Not run in browser or e2e.
44px X hit area: Chip.tsx adds an invisible 44px ::after (zIndex 1, above the root's own overlay) around the X for any chip with onRemove; visible size unchanged. Inherited chip list uses gap-y-3 (12px) so squares of wrapped rows do not overlap; 4px reach into the 8px column gap, no overlap with neighbours. Restore is a MUI Button: theme minHeight 44 already. `undo-2` added to BUILTIN_ICONS (copied from vendor/lucide/icons.json), so no library fetch. Not checked in a browser. No new tests (task 464).

### Review fixes (2026-12-21)
- M1 done: `rowTagIds(row)` (tag_ids + excluded_tag_ids) feeds `suggestedTag`; unit test in txDetailCalc.test.ts.
- M2 done: `TAG_SPEND_KEYS` in services/queryKeys.ts; `TAG_KEYS` = it; comment and detailHooks/mutationRefresh tests updated.
- M3 done: category-tag saves use TAG_SPEND_KEYS; tag saves add it only when dates changed (`rangeChanged` computed in TagDialog); account saves only when `add`/`del` is non-empty. Tests: useSaveAccount, useCategoryMutations.
- M4 done: Chip's X is a real labelled `<button>` (disabled follows the chip); a chip with onRemove and no onClick is `role=presentation`, tabIndex -1. 44px `::after` kept. Chips.test.tsx has two new tests. Enter/Space is native button behaviour (not simulated in jsdom). Focus query in TxDetailTags is `[data-tag][data-removed] button:not(:disabled)`.
- Minor 1 done: focus effect waits for `!isPending`, targets the expected state, clears itself once focused.
- Minor 2 done: one list sorted by tag id; removed chip keeps its place.
- Minor 3 done: ARCHITECTURE.md (037 bullet, 032 note, grants, decision 2026-12-21).
- Minor 4 done: txForm h_xfer_out en and ar.
- Minor 5 done: `tagSource` returns 'range'; new string `tag_from_range` (en, ar). Also fetchTagContext no longer skips category links when the row has no account (else they would read as range tags).
- Minor 6: the click was broken. Transfers out is not a user category, so parseReportParams dropped `cat=transfer_out`. `filterOptions` now keeps it (also appears in the Report category filter). Test in reportView.test.ts. Not checked: whether the Transactions page accepts `category=transfer_out`.
- Minor 7 done: Chip comment now states the gap a caller must keep (12px rows, 4px columns); MergeDialog and TransactionsToolbar use gap-2 (8px), so their X squares may overlap by 4px in the row gap: not changed (only the touch target shrinks in the overlap).
- Checks: typecheck, vitest (1633) green. `npm run lint` fails only in web/e2e/tx-inherited-tag-remove.spec.ts (tester's file, task 464); `eslint src` is clean.


### Verifier verdict (2026-12-21): PASS
Evidence: typecheck clean, lint clean, vitest 139 files / 1635 tests pass, full e2e 331 passed 0 failed. Screenshots (EN/AR, one inherited + one removed tag): /private/tmp/claude-503/s/074321502032/scratchpad/shot/tx-en.png, tx-ar.png. Not verified: SQL beyond the main session's live runs (17/17 RLS, 38/38 views); both SQL files not run end to end; real category_id of live transfer rows for the Transfers-out link.
