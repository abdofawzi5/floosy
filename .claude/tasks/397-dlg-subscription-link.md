# 397 — Subscription link and charges dialogs (with Find app)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (needs verify)
- **Depends on:** 396
- **Can run in parallel with:** 378–381, 385–387, 391, 392, 401, 402, 406, 411

## Goal
Port the link editor (category, domain, Find app via Brandfetch) and the charges list dialog.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/dialogs/subscription-link.js, subscription-charges.js
- src/services/brandSearch.ts
- docs/design/find-app/, docs/design/txn-create-subscription/
- docs/ARCHITECTURE.md → Security (Brandfetch)

## Acceptance criteria
- [ ] Find app sends only the typed name (digit tokens stripped) on button press; only `name` and a valid `domain` are used; the button is hidden when the client ID is empty.
- [ ] Save/delete link mutations invalidate only the subscriptions keys and the linked transactions keys listed in the hook; `subscription_link_source` is not part of the link dialog (reconciled in 399: it is a `transactions` column, set by the transaction-link flow; `subscription_links` has no such column).
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Logo fetching (Mac sync only).

## Result
Files (all under web/src): features/subscriptions/{dialogs.tsx (SubDialogSlots filled), SubLinkDialog.tsx, useSubLinkForm.ts, FindApp.tsx, useFindApp.ts, SubChargesDialog.tsx, linkHooks.ts (+ tests)}; services/{subLinkForm, subLinkData, subChargesData, subChargesCalc}.ts (+ tests); i18n/subscriptions.ts (lk_/fd_/ch_/mr_ keys, EN+AR, `SubKey` type); components/AppDialog.tsx (new `hideCancel` prop for the read-only charges dialog); e2e/subscriptions.spec.ts (+5 dialog tests), e2e/fixtures/subscriptions.ts (v_merchants).
- Merchant dialog = merchants feature's `MerchantEditDialog` with `withDomain`, title/doneText from subscription strings.
- `LINK_KEYS` (exported, tested) = subscriptions.all, ref.linkedCharges, transactions.all, review.all. Charges query uses `queryKeys.subscriptions.charges(<scope string>)`. Link peers (same-price warning) read the existing `subscriptions.links()` query, no extra fetch.
- Find app: button hidden while `BRANDFETCH_CLIENT_ID` is empty (it is empty in config.ts now); sends only `searchQuery(name)`; stale answers dropped.
- `subscription_link_source = manual` is not sent here: the old dialog never wrote it and it lives on `transactions` (migration 028, set by the transaction-link flow). Reconciled, AC amended. The `fromTxn` mode (opened from a transaction) IS wired (dialogs.tsx `SubDialog.fromTxn`, `SubLinkDialog` `fromTxn` + `onSaved`).
- Visual changes: MUI dialog/fields/segmented controls instead of old styles; Find results are a bordered list with a close button; the "cycle required" error shows under the cycle control, not as a banner. Not checked by eye at 375/1280, EN/AR, light/dark (e2e checked EN light only).
- Checks: typecheck, lint, vitest (1232), build, playwright subscriptions.spec (8) all green.
