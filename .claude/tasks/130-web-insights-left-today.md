# 130 — Web: insights registry and "left to spend today" card

- **Role:** executor
- **Complexity:** normal   → model: sonnet (money calculation + registry)
- **Status:** done (needs human click-through)
- **Depends on:** 121 (approved), 111
- **Can run in parallel with:** 126, 135, 147

## Goal
Create `web/screens/overview-insights.js` (ordered list of flag-gated insight cards; one mount call in overview.js) and the first card `web/screens/left-today.js`.

## Context (read only these)
- docs/design/overview-insights/DESIGN.md
- web/screens/overview.js, overview-calc.js (totals, left, daysIn)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Registry: `[{flag, load: () => import(...)}]`; Overview renders only cards whose flag is on; a card import is never fetched when its flag is off.
- [ ] Left today = (budget − spent this month) ÷ days left including today (Cairo); budget source per design; negative shows "over budget"; no budgets → helpful empty state.
- [ ] Pure calc exported with `selfCheck()` covering last day of month, over budget, no budget.
- [ ] Gated by `isOn('left_today')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Other cards.

## Result
Files: new web/screens/overview-insights.js (registry `INSIGHTS`, `mountInsights(ctx)`), left-today.js (card), left-today-calc.js (pure calc + selfCheck); edited web/screens/overview.js (one import, one mount slot `ins`, `category_id` added to the existing v_spending select, so no extra query); CSS appended to web/style.css under `/* ---- 130 ---- */`.
Checks: `node --check` on all web/screens; left-today-calc selfCheck passes (mid month, last day, over budget, no budget).
Notes: card shows for the current month only (null on closed months). Per-day = (budgets - spent in budgeted categories + spent today there) / days left incl. today (Cairo). Flag off = card module never imported, no hidden slot content. Progress bar width set via CSSOM `style.setProperty` (same as the hero bar), no inline style attribute.
Needs human: 375/1280 px, RTL, dark, keyboard focus on "Set a budget" link; link targets `#settings?tab=categories` (tab id assumed); Network-tab check with flag off (needs migration 012 live to toggle).

## Decided with the user (2026-11-29)
- Left to spend today = sum of category monthly budgets minus this month's spending in those categories, divided by days left (today included). Categories without a budget are left out. No budgets set = the card shows how to set one.
