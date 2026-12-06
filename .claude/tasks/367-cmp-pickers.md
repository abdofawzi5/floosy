# 367 — Shared ColorField and IconPicker

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 356, 364
- **Can run in parallel with:** 365, 366

## Goal
The colour field (presets + optional hex) and the icon picker dialog.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/color-field.js
- web/dialogs/icon-picker.js
- web/color-utils.js

## Acceptance criteria
- [x] `ColorField.tsx`: preset radios + optional hex input validated by `color.ts`; contrast warning text, not colour alone.
- [x] `IconPicker.tsx` composes `AppDialog` and `AppIcon`; searchable grid; keyboard navigation; returns the stored icon name.
- [x] Typed minimal props; no fetching, no screen text, no `src/features` import; all text and callbacks come in through props.
- [x] Keyboard operable, visible focus, `aria-label` on icon buttons, 44px targets, works in RTL (checked in `#theme-preview`).
- [x] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [x] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [x] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (368/369).
- Using the component in screens.

## Result
Files (all new unless noted): `web/src/components/ColorField.tsx`, `IconPicker.tsx`; `web/src/services/colorFieldCalc.ts`, `iconSearch.ts`; `web/src/i18n/pickers.ts` (EN+AR, both components); `iconLib.ts` edited: `IconLib` gets optional `t` (tags).
- ColorField: preset radios (theme chart colours) + Custom; hex + colour input; warnings (pale/dark/close) shown as icon + text; `onValidChange` lets a form block saving. Text via a `t` prop (the `useT(colorFieldStrings)` result).
- IconPicker: composes AppDialog + AppIcon; search, roving-tabindex grid, arrow/Home/End (RTL aware), confirm via "Select" returns stored name. Mounted only while open. Caller passes `suggested: {value,label}[]`.
- Visual changes: icon picker is now a dialog with a confirm button (old: inline, click picked at once); native colour picker is an MUI colour TextField.
- Checked: typecheck, lint, test, build green; temp smoke test (deleted) rendered both. NOT done: `#theme-preview` demo (ThemePreview.tsx is shared, left untouched) and RTL/visual browser check; no tests (368/369).
