# 367 — Shared ColorField and IconPicker

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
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
- [ ] `ColorField.tsx`: preset radios + optional hex input validated by `color.ts`; contrast warning text, not colour alone.
- [ ] `IconPicker.tsx` composes `AppDialog` and `AppIcon`; searchable grid; keyboard navigation; returns the stored icon name.
- [ ] Typed minimal props; no fetching, no screen text, no `src/features` import; all text and callbacks come in through props.
- [ ] Keyboard operable, visible focus, `aria-label` on icon buttons, 44px targets, works in RTL (checked in `#theme-preview`).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (368/369).
- Using the component in screens.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
