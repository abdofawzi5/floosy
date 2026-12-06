# 387 — Manual transaction dialog and cash FAB

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
