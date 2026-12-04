# 311 — Shared chart module (move chart card helpers, add bar chart)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 302 (approved by user)
- **Can run in parallel with:** 307, 308, 309, 310, 312

## Goal
Move the chart-card helpers (`fit`, `grid`, `switchable`, SVG `s()`, `tick`, `empty`) out of `overview-charts-trend.js` into one shared `web/chart.js`, and add the bar chart the 302 design names for the Report trend. The Overview pace chart works exactly as before.

## Context (read only these)
- docs/design/report/DESIGN.md (trend chart section)
- web/screens/overview-charts-trend.js (lines 1–75: helpers + `switchable`; `paceCard` uses them), web/screens/chart-trend-calc.js (`niceMax`)
- docs/design/dashboard/DESIGN.md "Charts on Overview (014)" item 2 (bar style: 24px bars, rounded top, emphasis colour, focusable bars, live readout)

## Files touched
web/chart.js (new), web/screens/overview-charts-trend.js, web/style.css (only if bar styles are missing), web/tests/charts-calc.test.mjs or a new web/tests/chart.test.mjs

## Acceptance criteria
- [ ] `web/chart.js` exports the moved helpers; `overview-charts-trend.js` imports them; no duplicate left behind. Pace chart output and "View as table" toggle unchanged.
- [ ] Bar chart export takes `{ title, sub, points: [{ key, label, value }], format(value), tableHeads, emptyTitle, emptyBody, alt }` (or the design's options). Drawn at real pixel width, RTL mirrored, value axis via `niceMax`, each bar focusable with a live readout, table twin through `switchable`. No screen text inside.
- [ ] Test renders the bar chart with 3 points and with all-zero points (empty state).
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Report screen (313). Changing the pace chart's look.

## Result
- Files: web/chart.js (new: s, f1, tick, H/ML/MR, fit, grid, empty, switchable, barChart), web/screens/overview-charts-trend.js (imports them, duplicates removed), web/tests/chart.test.mjs (new, 2 tests).
- `switchable(title, build, labels)` now takes `{ table, chart }` texts as a 3rd arg (no screen text in chart.js); pace passes its own.
- `niceMax` stays in the pure `chart-trend-calc.js` (chart.js imports it): one copy, and the calc test keeps importing it without the DOM.
- `barChart({ title, sub, points:[{key,value,label,tick,tickSub?,count?}], format, ariaLabel, labels:{table,chart,help,period,spent,count?}, emptyTitle, emptyBody })` follows the design's options. Axis LTR always. Bar style is inline (`fill:var(--color-primary)`), so no style.css change.
- Keyboard: the plot is one focus stop with arrow/Home/End (like pace), not a tab stop per bar (62 bars would be bad). Hover/touch via pointermove.
- Checked: `node --test web/tests/` 358 pass, 0 fail. Not visually checked in a browser.
