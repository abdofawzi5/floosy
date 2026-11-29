# 132 — Web: daily spending heatmap and no-spend streaks

- **Role:** executor
- **Complexity:** normal   → model: sonnet (card + pure calc)
- **Status:** done (needs human click-through)
- **Depends on:** 131 (registry)
- **Can run in parallel with:** 126, 135, 147

## Goal
Card `web/screens/heatmap.js` + pure `web/screens/heatmap-calc.js` (`selfCheck()`): calendar of daily spending, current and longest no-spend-day streak.

## Context (read only these)
- docs/design/overview-insights/DESIGN.md
- overview-calc.js dayTotals
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Daily totals in Cairo days from spending rows only (same rule as v_spending); one query per shown range.
- [ ] Streak rules in selfCheck: today not counted until the day ends (or per design), month boundary, empty data.
- [ ] Each cell has a text value for screen readers.
- [ ] Registers its card with one line in web/screens/overview-insights.js (the registry 130 creates); no other edit to overview.js.
- [ ] Gated by `isOn('heatmap')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Other cards.

## Result
- Files: web/screens/heatmap.js, web/screens/heatmap-calc.js (heat, startOffset, selfCheck), one line in web/screens/overview-insights.js, CSS under `/* ---- 132 ---- */` in web/style.css.
- Reuses ctx.rows (the month's v_spending rows already loaded) and overview-calc dayTotals: no extra query, flag off = module never imported.
- Streak: today counts as a zero day while it has no spending; closed month runs to its last day; no carry across months. Levels from quartiles of non-zero days; legend shows the cut-offs. Cells have aria-label, live region, table toggle.
- Checked: node --check on 3 files, selfCheck ok.
- Not checked (no browser): 375/1280 px, RTL, dark, focus ring, Network tab. Limit: a closed month with zero rows shows the empty text (ctx has no month; overview.js not edited).
