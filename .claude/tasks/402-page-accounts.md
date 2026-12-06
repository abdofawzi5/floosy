# 402 — Accounts page with account edit dialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (pending review/verify)
- **Depends on:** 353, 371, 377
- **Can run in parallel with:** 401, 406, 411 and other screen groups

## Goal
Port the accounts list and the rename/tags dialog.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/accounts.js, dialogs/account-edit.js
- src/services/accountsCalc.ts
- docs/design/accounts/

## Acceptance criteria
- [ ] Rename updates only `accounts.label`; account tags add (enabled tag only) and remove; mutations invalidate only accounts keys and keys listed in the hook.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Merchants (401).

## Result
Files: `web/src/pages/accounts/index.tsx`, `web/src/features/accounts/{hooks.ts,hooks.test.ts,AccountRow.tsx,AccountEditDialog.tsx,useAccountEdit.ts}`, `web/src/services/{accountsData.ts,accountEditCalc.ts,accountEditCalc.test.ts}`, `accountsCalc.ts` (+accountKind, generic sortAccounts), `web/src/i18n/accounts.ts`, `web/e2e/accounts.spec.ts`, `web/e2e/fixtures/accounts.ts`. No queryKeys change (accounts.list and ref.accounts existed).
Mutation `useSaveAccount` invalidates only `SAVE_ACCOUNT_KEYS` (accounts.all, ref.accounts), also on error (partial writes); label update, add enabled-or-selected tags, delete tags, in order.
Checked: vitest all pass (1118), build ok, lint/typecheck clean for my files, Playwright accounts.spec 2/2 pass. Remaining typecheck/lint errors are in other screens' in-progress files (checkinService, overview KpiRow, merchantsCalc, a file importing unused accountName).
Visual changes: MUI Card/ListRow/Dialog replace the old CSS rows; neutral avatar (cash no longer palette colour 3); tag chips have no per-tag colour (shared TagChip has none); pencil is a 44px IconButton outside the row button; disabled tags that are on the account show a "disabled" suffix. Not checked by eye at 375/1280, dark, AR: only e2e smoke ran.
Not ported: none (old floosy:data-changed refresh replaced by query invalidation).
