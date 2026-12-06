# 401 — Merchants page with edit and merge dialogs

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (awaiting verify)
- **Depends on:** 353, 371, 377
- **Can run in parallel with:** 402, 406, 411 and other screen groups

## Goal
Port the merchants list, merchant edit (name, category, domain) and the permanent merge.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/merchants.js, dialogs/merchant-edit.js, dialogs/merchant-merge.js
- src/services/merchantsCalc.ts
- docs/design/merchants/
- docs/ARCHITECTURE.md → Security (merge_merchants owner-only, permanent)

## Acceptance criteria
- [ ] Merge calls the `merge_merchants` RPC only after `ConfirmDialog` naming the merchants and saying it is permanent; limit text kept as today.
- [ ] Edit and merge invalidate only merchants keys, reference `merchants` and the transaction keys listed in the hook.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Accounts (402).

## Result
Files: `web/src/pages/merchants/index.tsx`, `web/src/features/merchants/` (hooks, useMerchantsPage, useMergeFlow, useEditForm, count, MerchantRow, MerchantEditDialog, MergeDialog, hooks.test), `web/src/services/merchantsData.ts`, additions to `merchantsCalc.ts` (+tests: validateEdit, pluralForm, asSort), `web/src/i18n/merchants.ts`, `web/e2e/merchants.spec.ts`, `web/e2e/fixtures/merchants.ts`. No new query keys (existing `merchants.*`).
Checked: typecheck (no merchants errors; other screens' in-progress errors remain), lint (only `pages/checkin/index.tsx`, not mine), test 1140 pass, build ok, e2e merchants 3 pass.
Mutations (arrays exported in hooks.ts, tested): category = merchants, ref.merchants, transactions, overview, review; rename = merchants, ref.merchants, transactions, subscriptions, review; merge = rename keys + overview. Merge calls `merge_merchants` only from ConfirmDialog (min 2 merchants, dropped-links count and text kept).
Visual changes: MUI Card/list, MUI search field and sort select, merge step 2 is a ConfirmDialog (red button, "permanent" wording) instead of a swapped dialog body, kept merchant tag is a Chip, actions stack under the row on mobile.
Not checked: manual 375/1280 EN/AR light/dark pass (not run; only the e2e smoke). Edit dialog's domain field is built (`withDomain` prop) but the Merchants page does not enable it (old page did not); Subscriptions (task for that screen) can use `MerchantEditDialog` with `withDomain`.
