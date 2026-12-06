# 392 — Review cards: missing subscriptions and amount suggestions

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 391
- **Can run in parallel with:** 378–381, 396, 401, 402, 406, 411

## Goal
Port the two review cards.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/review-missing.js, sub-amount-suggest.js
- src/services/reviewMissingCalc.ts, subAmountSuggestCalc.ts
- docs/design/subs-review-missing/, docs/design/sub-amount-suggest/

## Acceptance criteria
- [ ] Each card is a feature component with its own key; accept/dismiss mutations invalidate only that card and the keys listed in the hook.
- [ ] "Not a subscription" rows stay hidden as today.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Subscriptions page (396).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
