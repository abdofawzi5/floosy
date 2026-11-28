# 130 — Web: insights registry and "left to spend today" card

- **Role:** executor
- **Complexity:** normal   → model: sonnet (money calculation + registry)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- Left to spend today = sum of category monthly budgets minus this month's spending in those categories, divided by days left (today included). Categories without a budget are left out. No budgets set = the card shows how to set one.
