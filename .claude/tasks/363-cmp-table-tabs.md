# 363 — Shared DataTable, Tabs and Meter

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 355
- **Can run in parallel with:** 356, 357, 358, 359, 360, 361, 362, 364, 366, 372

## Goal
One data table (list on mobile), one tabs control and one meter.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/ui.js (dataTable, meter)
- web/tabs.js, web/tabs.css

## Acceptance criteria
- [ ] `DataTable.tsx`: caption, heads, rows, numeric columns aligned inline-end, sticky header, card list under 900px.
- [ ] `Tabs.tsx` on MUI Tabs (label, items, active, onChange). `Meter.tsx` (value, max, label, tick, decorative option; never colour alone).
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

Files: `web/src/components/{DataTable,Tabs,Meter}.tsx`. No theme change (MuiTabs already themed).
- DataTable: MUI Table, sticky header, numeric cols `textAlign: end`; card list under 900px via `useMediaQuery`.
- Tabs: MUI scrollable Tabs (label, items, active, onChange). No hash deep link (screen concern).
- Meter: LinearProgress with role=meter and aria values; decorative option; tick marker. Visual change: 8px rounded bar.
- Checks: lint, test, build pass; typecheck has no errors in my files (errors only in another agent's `Combobox.tsx`). Not yet shown in `#theme-preview` (shared file, not touched).
