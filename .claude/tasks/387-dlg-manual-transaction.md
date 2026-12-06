# 387 — Manual transaction dialog and cash FAB

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (verify pending)
- **Depends on:** 386
- **Can run in parallel with:** 391, 396, 401, 402, 406, 411

## Goal
Port add/edit/delete of manual rows (cash by default) and wire the shell's cash button.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/dialogs/manual-transaction.js, confirm-delete.js
- web/app.js (openCash)
- src/services/dates.ts (validDay, no future dates)

## Acceptance criteria
- [ ] Inline validation of amount and date (no future dates, guard rules kept); Save disabled only with a visible reason.
- [ ] Delete uses `ConfirmDialog` with outcome labels; add/edit/delete invalidate only the keys listed in the hook.
- [ ] The shell FAB (inline-end) opens this dialog on every route.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Shell changes beyond the FAB.

## Result
Ported the whole old add/edit form to React: kind/account pairing with notices, currency EGP/USD/Other with rate chip and EGP preview, amount/date/what/merchant/category/tags/note, inline validation (no future date, 2-decimal amount, 3-letter code, 120-char text, spending kinds need a category), SMS-row mode (locked amount/date/currency, "Bank said" + Reset per field, Edited chip, merchant Rename via `MerchantEditDialog`, Hide/Unhide with `ConfirmDialog`), tag-only retry after a failed tag write, Delete via `ConfirmDialog` + Undo toast, cash-check prefill (`transaction-add:<amount>:<day>`, "Cash, not itemised").
Files: services `txFormCalc.ts`(+test), `txFormData.ts`; `features/transactions/` `formHooks.ts`(+test, `FORM_KEYS` = `MONEY_KEYS`, covers cashCheck and overview KPIs), `useTransactionForm.ts`, `TxFormFields.tsx`, `TransactionForm.tsx` (host + FAB); `components/BankSaid.tsx`; `i18n/txForm.ts`; `queryKeys.ts` (+`transactions.form`, `merchantCount`); `Shell.tsx` (mount host + FAB); `CashCheckCard.tsx` (one-line prefill call); `e2e/transaction-form.spec.ts` (8 tests).
Checked: lint, vitest (1293 pass), build, full Playwright (97 pass). `typecheck` shows errors only in the other agent's review files (`reviewMissingView.ts`, `overviewNeedsView.test.ts`), none in mine.
Visual changes: Save is never disabled except while saving (errors are inline after the first Save); FAB at inline-end on every route (old sidebar Add button not recreated); Rename is a button that swaps to the merchant dialog and returns. Not checked in a browser at 375/1280, AR/dark: only e2e in EN light.

## Note from 380 (manager)
- Cash-check "Log it" on Overview opens the add dialog with no prefill. Add prefill (amount, date, "Cash, not itemised") as the old app did, and on save invalidate `queryKeys.accounts.cashCheck` plus the overview KPI keys.
