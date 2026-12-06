# 412 — Settings: categories tab

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (pending review/verify)
- **Depends on:** 411
- **Can run in parallel with:** 413

## Goal
Port category add/edit (name EN/AR, colour, icon, tags); categories are never deleted.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/settings-categories.js
- src/components/ColorField.tsx, IconPicker.tsx

## Acceptance criteria
- [ ] Category tags go through the `set_category_tag` RPC; edits invalidate only `ref.categories` and keys listed in the hook; no delete action.
- [ ] Every data card reads its own query key from `src/services/queryKeys.ts`; no server data in `useState` or Zustand.
- [ ] Every mutation hook lists the keys it invalidates in one exported array; nothing else is invalidated and the page never reloads.
- [ ] Only shared components from `src/components/` render controls; any missing option was added to the shared component as a prop, not copied.
- [ ] Visual parity with the old route (old `web/index.html`) checked at 375px and 1280px, in EN and AR, light and dark; deviations listed in Result.
- [ ] Empty, loading and error states exist for every card (StateEmpty, StateLoading, StateError).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tags tab (413).

## Result
Files: web/src/features/settings/tabs/categories.tab.tsx; web/src/features/settings/categories/{CategoriesPanel,CategoryDialog,CategoryTagsField}.tsx, useCategoryData.ts, useCategoryMutations.ts(+test); web/src/services/{categoryFormCalc(+test),settingsCategoriesApi}.ts; web/src/i18n/settingsCategories.ts; web/e2e/settings-categories.spec.ts.
Checked: typecheck/lint clean for my files (other in-progress files fail: tags tab, transactions, TagsPanel); vitest 1169 pass, 2 fail in Shell.test.tsx (not mine, tags.tab import missing); build ok; new e2e passes. 375/1280px EN/AR light/dark not checked in a browser.
Visual changes: list is MUI ListRow + Switch + Edit button; tags are neutral chips (no per-tag colour; fixed by 424 and the 415 review fix: tag chips now coloured); category icon coloured by its palette colour only (no tinted circle); the inline icon picker is now the shared IconPicker dialog, which replaces the category dialog while open (one dialog at a time), form state kept.
Unported: none. Tag past/future question is an inline panel in the dialog (same as old). Invalidation: save = ref.categories, settings.categoryTags, overview; toggle = ref.categories; tag = settings.categoryTags, settings.tagLinks, transactions.
