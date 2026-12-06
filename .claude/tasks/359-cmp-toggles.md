# 359 — Shared Switch, Segmented and RatingToggle

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 355
- **Can run in parallel with:** 356, 357, 358, 360, 361, 362, 363, 364, 366, 372

## Goal
One switch, one segmented control and one yes/no rating toggle.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/ui.js (switchControl, segmented)
- web/rating.js

## Acceptance criteria
- [ ] `Switch.tsx` (MUI Switch with visible label), `Segmented.tsx` (MUI ToggleButtonGroup, exclusive), `RatingToggle.tsx` (yes/no/none, labels from props).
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
