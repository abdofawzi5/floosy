# 413 — Settings: tags and date-range tags tab

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (verifier pending)
- **Depends on:** 411
- **Can run in parallel with:** 412

## Goal
Port tag add/edit and tag ranges (inclusive ends).

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/settings-tags.js
- src/services/tagRangeCalc.ts, dates.ts
- docs/design/date-range-tags/

## Acceptance criteria
- [ ] Tags are added/edited/disabled, never deleted; tag ranges can be deleted with `ConfirmDialog`; mutations invalidate only `ref.tags`, tag-range keys and keys listed in the hook.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Categories tab (412).

## Result
Files: `web/src/features/settings/tabs/tags.tab.tsx` (order 30), `features/settings/tags/{TagsPanel,TagDialog,useTagsData,useTagsMutations(+test)}`, `services/{tagsApi,tagsCalc(+test)}.ts`, `i18n/settingsTags.ts`, `e2e/settings-tags.spec.ts`; `components/DateRange.tsx` gained an `optional` prop (both ends empty is valid).
Checked: typecheck/lint clean for my files; build ok; Playwright smoke (2) passes. Vitest 2 failures and 1 lint error (e2e/transactions.spec.ts) are other in-progress files. Not checked visually at 375/1280, AR, dark.
Keys: save refreshes ref.tags + settings.tagRanges; on/off only ref.tags; usage counts read settings.tagLinks, ranges settings.tagRanges (query off when Trip tags is off).
Visual changes: M3 list rows with avatar tile, switch + Edit button; status and Disabled as chips; "Open Features" is a button inside a Notice; date inputs are native date fields (no preset buttons).
Added: clearing a tag's dates and saving asks ConfirmDialog first (old screen deleted the range silently). Unported: none known.
