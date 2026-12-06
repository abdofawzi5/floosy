# 386 — Transaction detail dialog (edit category, note, kind, tags, link)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (pending review)
- **Depends on:** 385
- **Can run in parallel with:** 391, 396, 401, 402, 406, 411

## Goal
Port the transaction detail/edit dialog and the ask-one helper.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/dialogs/transaction-detail.js, ask-one.js
- src/services/editCalc.ts
- docs/ARCHITECTURE.md → Security (owner write rights, frozen SMS columns, bank_values)
- docs/design/edit-transaction/

## Acceptance criteria
- [ ] Uses `AppDialog`, `Field`, `Combobox`, `Chip`, `RatingToggle`; SMS rows show frozen fields read-only and "Bank said" with reset, as today.
- [ ] Each save is one `useMutation` to the same table/columns the old dialog wrote; it invalidates only the affected keys (that transaction, the list, and the month totals it can change), listed in the hook.
- [ ] Hide (not delete) for SMS rows; create-subscription-from-transaction behaviour kept.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Manual transactions (387).

## Result
Files: `web/src/features/transactions/{TransactionDetail.tsx,TxDetailTags.tsx,detailHooks.ts(+test)}`, `web/src/services/{txDetailCalc.ts(+test),txDetailData.ts}`, `web/src/i18n/txDetail.ts`, `web/e2e/transaction-detail.spec.ts`. Edited: `Shell.tsx` (mounts `TransactionDetailHost` once), `ReportBiggest.tsx` (rows open the dialog), `AppDialog.tsx` (`lead.danger:false` option), `subscriptions/{dialogs.tsx,SubLinkDialog.tsx}` (`fromTxn` option), `e2e/report.spec.ts` (row buttons made the old name regex ambiguous).
- Same writes as the old dialog: `transactions` update (category_override, note, subscription_link_source/id, fx_rate/fx_source), `transaction_tags` insert/delete, `worth_it` update, manual delete with Undo. Invalidation lists `MONEY_KEYS`, `TAG_KEYS`, `WORTH_KEYS` in `detailHooks.ts`, tested.
- Create-subscription-from-transaction: button opens `SubLinkDialog` through `SubDialogSlots` with `{kind:'link', rowId:null, fromTxn:{merchantId,currency}}`; an existing detected subscription of the merchant opens for edit instead (as before).
- Gaps: the old dialog had NO "Bank said"/reset/frozen fields/hide (those belong to the form, task 387), so none here; "Edit" opens `transaction-form:<id>` (387). (Closed later: saving the subscription dialog opened from a transaction reopens `transaction-detail:<id>:<linkId>` with that subscription picked; cancel reopens the detail. Unsaved category/note edits are not carried over. Via `onSaved` on `SubDialogSlots`/`SubLinkDialog`/`useSubLinkForm`; `parseDetailId` tested.) tag chips have no colour (TagChip has none). Visual check at 375/1280, AR/dark not done by hand; only the e2e smoke ran (light, EN).
- Checks: typecheck, lint, vitest (all), build green; e2e transactions/report/transaction-detail pass.

## Note from 406 (manager)
- Also wire the Report page biggest-transaction rows (`web/src/features/report/`) to open this detail dialog, as the old report did.
