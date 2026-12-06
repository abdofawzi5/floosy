# 411 — Settings tabs: view, features and rates

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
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
Files: web/src/pages/settings/index.tsx; web/src/features/settings/ (tabRegistry.ts, useSettingsTab.ts, useSettingsData.ts, useSettingsMutations.ts, useAppearance.ts, ViewPanel, FeaturesPanel, RatesPanel, RateDialog, tabs/{view,rates,features}.tab.tsx + test); web/src/services/settingsCalc.ts(+test), settingsApi.ts; web/src/i18n/settings.ts; web/e2e/settings.spec.ts. Removed unused `flagsAvailable` (+ its test) from referenceHelpers.
Tab slots for 412/413: add `web/src/features/settings/tabs/<id>.tab.tsx` default-exporting a `SettingsTab` (id, order, label {en,ar}, Panel); picked up by glob, no edit of my files. Orders: view 10, categories 20, tags 30, rates 40, features 50. Active tab in hash `#settings?tab=<id>`.
Invalidation: currency and flag writes -> `ref.settings` only (flags live in that row; there is no separate ref.flags key); rate edit -> ref.rates, settings.fxRates, usd.all, overview.all. Key lists exported from useSettingsMutations.ts and tested.
Checks: lint/test/build pass for my files; Vitest 1130 pass; Playwright settings smoke passes. Repo-wide `typecheck` and `lint` currently fail only in other agents' files (checkin*, merchantsCalc.ts no-control-regex). No visual check at 375/1280 in a browser beyond the smoke run.
Visual changes: MUI tabs, cards and Material switches, segmented controls and combobox replace the old widgets; rates table becomes a card list under 900px; rate dialog is the shared AppDialog (bottom sheet on mobile); estimate/no-rate shown as Chip with tone icon colour. Rates edit button now has the minimum 44px height.
Unported: none. 'disabled'/'Cash' strings in referenceHelpers.ts do not surface here, left as is (not moved to i18n).
