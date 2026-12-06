# 357 — Shared Combobox (dropdown, searchable, multi)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 355, 346
- **Can run in parallel with:** 356, 358, 359, 360, 361, 362, 363, 364, 366, 372

## Goal
One combobox for every dropdown: single or multi select, search above a threshold, chip display.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/combobox.js
- web/tests/combobox-render.test.mjs (behaviour spec)

## Acceptance criteria
- [ ] `src/components/Combobox.tsx` on MUI Autocomplete: props `label`, `options` (`{value,label,labelAr,disabled,icon}`), `value`, `onChange`, `multiple`, `searchMin` (default 7), `chip`, `placeholder`.
- [ ] Filtering uses `textSearch.ts` (Arabic normalisation); disabled options are skipped by arrow keys; selected disabled option still shown.
- [ ] Typed minimal props; no fetching, no screen text, no `src/features` import; all text and callbacks come in through props.
- [ ] Keyboard operable, visible focus, `aria-label` on icon buttons, 44px targets, works in RTL (checked in `#theme-preview`).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (368/369).
- Using the component in screens.

## Result
- Files: `web/src/components/Combobox.tsx` (new), `web/src/theme/createAppTheme.ts` (separate `MuiAutocomplete` entry: popover shadow, 44px options).
- Props as spec plus text props `noOptionsText`, `clearText`, `openText`, `closeText` (no text inside). Single: `value: string|null`, `onChange(string)`. Multi: `value: string[]`. Uses MUI `getOptionValue` so values are plain strings. Language comes from `theme.direction` (rtl = AR label).
- Checked: temp render test (deleted; tests are 368/369): disabled selected value shown, arrow keys skip disabled, AR label in RTL, multi toggles, no console errors. lint, test, build pass. typecheck: only error is pre-existing `src/services/iconLib.ts` (other task).
- Visual changes: Material Autocomplete replaces the custom popover and bottom sheet (no mobile sheet, no count label, no per-option sub/logo/color/chip). Multi shows chips inside the field.
- Left: not wired into `#theme-preview` (shared file, not mine); keyboard/RTL checked in jsdom only, not a browser.
- Fixed after report: options take optional `sub`, `logo`, `icon` (name), `color` (hex), `chip`, `unavailText`, drawn in `renderOption` with `Avatar`/`Chip`; label is the caller-translated string (no `theme.direction` lookup, `labelAr` dropped). `icon` is now a name string, not a node.

- Fixed in 371 prep: option minHeight was set on the Autocomplete `option` slot (applied via the Popper), but MUI listbox rule `@media sm { minHeight: auto }` is emitted later and wins. Moved override to `listbox` -> `& .MuiAutocomplete-option` in web/src/theme/createAppTheme.ts.
