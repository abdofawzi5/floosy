# 029 — Web: Overview charts 1 and 2 (spending vs pace, last 6 months)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (unverified in a browser)
- **Depends on:** 028
- **Can run in parallel with:** 030, 031, 032, 033, 034, 035, 036

## Goal
Draw the pace line and the 6-month bars as inline SVG exactly as designed, from the `data` object of 028.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Charts on Overview (014) items 1, 2, Table twin, Empty, Colour
- `docs/design/dashboard/prototype.html` (pace and months chart code) and `prototype.css` (chart classes)
- Task 028 → Data contract
- `web/ui.js`, `web/format.js`, `web/i18n.js`

## Files
- `web/screens/overview-charts-trend.js`
- `web/screens/chart-trend-calc.js` (pure): `cumulative(days, daysInMonth, today)`, `paceLine(...)`, `niceMax(values)`, `dayTicks(daysInMonth)` (1, 8, 15, 22, last).

## Acceptance criteria
- [ ] The last point of the pace line equals the hero figure; the forecast end equals the hero forecast; closed months have no forecast line.
- [ ] The 6-month bars end at the selected month; the selected bar is in the brand colour with its value; the others are grey. In USD mode an estimated month has an asterisk and a missing month shows a dash with a note.
- [ ] Hover, touch drag and Left/Right/Home/End read one day in the live line; each month bar is focusable and reads out.
- [ ] "View as table" works on both; each has its own empty state.
- [ ] RTL mirrors (day 1 and the oldest month at the inline start; value axis on the inline-start side); drawn at the real pixel width so labels stay 12px; light and dark.
- [ ] Only the two files above changed.

## Out of scope
- Category charts (030). Chart libraries (none; inline SVG only).

## Result
Files: web/screens/overview-charts-trend.js (render: pace + 6-month cards), web/screens/chart-trend-calc.js (pure: cumulative, paceLine, niceMax, dayTicks, monthValues, selfCheck). No CSS added: style.css already holds the .plot/.legend/.tbl/.chart-empty classes from 014.
Checks: node --check on both; chart-trend-calc selfCheck() passes.
Criteria (none checked in a browser; no browser available):
- Pace last point = hero, forecast end = hero forecast: same forecast() as overview.js on cumulative days; closed month has no forecast line. UNVERIFIED against live data.
- 6-month bars, selected in brand colour with value, asterisk for estimate (monthRate().estimated), dash + note when no rate: coded. UNVERIFIED.
- Hover/touch/Left/Right/Home/End on pace, focusable bars with readout: coded. UNVERIFIED.
- View as table on both, own empty states: coded. UNVERIFIED.
- RTL mirror, real pixel width via ResizeObserver, tokens only: coded. UNVERIFIED.
- Only two files changed: yes.
Note: when USD mode has no rate, render() draws nothing (overview.js already shows the warn card instead).
