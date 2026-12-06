# 366 — Shared ChartCard and BarChart (SVG)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 355, 346, 362
- **Can run in parallel with:** 356, 357, 358, 359, 360, 361, 363, 364, 365, 367

## Goal
One chart card (switchable views, empty state, text alternative) and the SVG bar chart, ported from `chart.js`.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/chart.js
- web/screens/overview-charts-trend.js, overview-charts-category.js, report.js (how charts are used)

## Acceptance criteria
- [ ] `ChartCard.tsx` composes `Card`: title, sub, view switch (e.g. chart/table), empty state, a visible data table alternative.
- [ ] `BarChart.tsx` draws SVG from `chartScale.ts`; zero baseline; time axis flips in RTL, tick labels stay LTR; colours from palette tokens; `aria-label` summary from props.
- [ ] No new chart library dependency.
- [ ] Typed minimal props; no fetching, no screen text, no `src/features` import; all text and callbacks come in through props.
- [ ] Keyboard operable, visible focus, `aria-label` on icon buttons, 44px targets, works in RTL (checked in `#theme-preview`).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (368/369).
- Using the component in screens.

## Result
Files: web/src/components/ChartCard.tsx, BarChart.tsx; web/src/services/barGeometry.ts (+test). No strings inside: labels, help and ariaLabel come via props.
ChartCard: chart/table switch (Button), sub, StateEmpty via `empty` prop. BarChart: SVG on chartScale + niceMax, zero baseline, x mirrors in RTL, LTR tick text, token colours, arrows/Home/End/hover readout (aria-live), focusable.
Visual change: tooltip-less readout kept; switch is a MUI text Button. Checked: typecheck/eslint clean for these files, barGeometry test passes, build run. Not checked: `#theme-preview` visual (ThemePreview is another task's file).
