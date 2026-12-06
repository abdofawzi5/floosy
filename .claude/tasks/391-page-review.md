# 391 — Review page with groups and bulk categorise

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 353, 371, 377, 386
- **Can run in parallel with:** 378–381, 396, 401, 402, 406, 411

## Goal
Port the Review inbox: grouped items, bulk categorise bar, pre-2025 items skipped.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/review.js, review-groups.js
- src/services/reviewSuggestCalc.ts
- docs/design/review-groups/

## Acceptance criteria
- [ ] Groups use `GroupBlock`/`TxRow`; bulk bar (only `--elevation-popover` shadow) categorises selected rows in one mutation.
- [ ] A categorise invalidates only the review list, the Review badge key and the month keys it changes; the item leaves the list without reloading the page.
- [ ] Rows open the shared transaction detail dialog from 386 (no copy).
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Review cards (392).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
