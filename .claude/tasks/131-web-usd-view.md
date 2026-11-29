# 131 — Web: months in USD next to EGP

- **Role:** executor
- **Complexity:** normal   → model: sonnet (card from an approved design)
- **Status:** done (needs human click-through)
- **Depends on:** 130 (registry)
- **Can run in parallel with:** 126, 135, 147

## Goal
Card `web/screens/usd-view.js`: monthly totals in EGP and USD side by side using `v_month_rates`, estimated months marked.

## Context (read only these)
- docs/design/overview-insights/DESIGN.md
- web/data.js monthRate, overview-calc.js convert
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Uses already-loaded rates (data.js) and v_monthly_totals; months without a rate show "no rate" not 0.
- [ ] Registers its card with one line in web/screens/overview-insights.js (the registry 130 creates); no other edit to overview.js.
- [ ] Gated by `isOn('usd_view')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Rate editing.

## Result
- Added `web/screens/usd-view.js` (async render; table of last 4 months: EGP, rate, USD; "Estimated rate" gold chip + footnote; "No rate" chip + Settings link, never converts without a rate). Rates from data.js cache (`monthRate`), `convert`/`rateNotice` from overview-calc.js; one query to `v_monthly_totals` only when the card renders.
- One registry line in `web/screens/overview-insights.js` (flag `usd_view`, lazy import: flag off = no import, no query). CSS appended to style.css under `/* ---- 131 ---- */`.
- Checked: `node --check` on both files. Not checked (needs a browser): Network tab with flag off, 375/1280 px layout, RTL, focus.
- Note: estimate chip tooltip uses `title` (not keyboard-reachable); the footnote carries the same text.
