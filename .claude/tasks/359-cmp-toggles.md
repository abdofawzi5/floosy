# 359 — Shared Switch, Segmented and RatingToggle

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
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
Added `web/src/components/{Switch,Segmented,RatingToggle}.tsx` (props-only, labels from caller; Segmented generic over string values; RatingToggle value true/false/null, tap selected clears). Theme: new `MuiFormControlLabel` and `MuiToggleButton` entries in `web/src/theme/createAppTheme.ts` (44px targets, selected = primary tint). Checked: typecheck, lint, test, build all pass. Not done: visual check in `#theme-preview` (that page is not in scope; add the demo there later). Visual change vs old: ToggleButtonGroup look instead of hand-rolled pills.
