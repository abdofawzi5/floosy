# 396 — Subscriptions page

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 353, 371, 377
- **Can run in parallel with:** 378–381, 385–387, 391, 392, 401, 402, 406, 411

## Goal
Port the subscriptions list, groups, summary and logos.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/subscriptions.js
- src/services/subSummaryCalc.ts, subLinksCalc.ts
- docs/design/subscriptions/, subscription-groups/, subscription-category/, subscription-logos/

## Acceptance criteria
- [ ] Summary and list are separate cards with separate keys; the subscription's own category is shown (merchant optional).
- [ ] Row actions open the dialog slots that 397 fills.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Dialogs (397).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
