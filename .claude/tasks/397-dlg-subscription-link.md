# 397 — Subscription link and charges dialogs (with Find app)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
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
- [ ] Save/delete link mutations invalidate only the subscriptions keys and the linked transactions keys listed in the hook; `subscription_link_source` sent as `manual`.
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
