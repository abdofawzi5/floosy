# 411 — Settings tabs: view, features and rates

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 353, 371, 377
- **Can run in parallel with:** 378–381, 385–387, 391, 392, 396, 397, 401, 402, 406, 407

## Goal
Port the settings page with its tabs and the view (appearance, default currency), features (flags) and rates tabs.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/settings.js, settings-view.js, settings-features.js, settings-rates.js, settings-common.js
- docs/design/settings-tabs/

## Acceptance criteria
- [ ] Tabs use the shared `Tabs`, active tab kept in the hash; tab slots for Categories and Tags exist (412, 413).
- [ ] Flag change invalidates only `ref.flags` (cards that depend on a flag show/hide); default currency invalidates only `ref.settings`; a rate edit invalidates only the rates key and the month keys it changes.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Categories and tags tabs (412, 413).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
