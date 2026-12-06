# 386 — Transaction detail dialog (edit category, note, kind, tags, link)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Note from 406 (manager)
- Also wire the Report page biggest-transaction rows (`web/src/features/report/`) to open this detail dialog, as the old report did.
