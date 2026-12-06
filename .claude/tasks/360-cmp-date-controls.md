# 360 — Shared MonthPicker and DateRange

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (needs review; #theme-preview not wired)
- **Depends on:** 355, 346
- **Can run in parallel with:** 356, 357, 358, 359, 361, 362, 363, 364, 366, 372

## Goal
One month picker and one date-range control with presets.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/ui.js (monthPicker, rangePresets, dateRange)
- web/day-check.js

## Acceptance criteria
- [ ] `MonthPicker.tsx`: months list + current + `onChange`; prev/next chevrons mirror in RTL.
- [ ] `DateRange.tsx`: from/to inputs, presets from `dates.ts` `rangePresets`, inline error from `rangeError`, summary text from props.
- [ ] Typed minimal props; no fetching, no screen text, no `src/features` import; all text and callbacks come in through props.
- [ ] Keyboard operable, visible focus, `aria-label` on icon buttons, 44px targets, works in RTL (checked in `#theme-preview`).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (368/369).
- Using the component in screens.

## Result
Files: web/src/components/MonthPicker.tsx, web/src/components/DateRange.tsx, web/src/services/dateRangeIssue.ts (rangeIssue, activePreset), web/src/i18n/dateControls.ts (EN+AR). Reuses the existing MuiToggleButton theme entry (359); no theme edit.
Visual changes: month picker is MUI select + bordered chevron icon buttons (mirrored in RTL); presets are a ToggleButtonGroup; error is FormHelperText.
Checks: eslint on my files clean; typecheck has no errors in my files (whole-repo typecheck currently fails in another agent's src/components/Combobox.tsx); test and build pass.
Left: not added to #theme-preview (ThemePreview.tsx outside my folders), so RTL/keyboard not checked visually. No MUI icons package, chevrons are inline SvgIcon paths.
