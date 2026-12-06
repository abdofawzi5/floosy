# 401 — Merchants page with edit and merge dialogs

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
