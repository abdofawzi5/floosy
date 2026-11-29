# 139 — Web: cash check card and prompts

- **Role:** executor
- **Complexity:** normal   → model: sonnet (calc + card from an approved design)
- **Status:** done (needs human click-through)
- **Depends on:** 123 (approved), 088 (manual dialog final name), 111, 132 (insights registry order)
- **Can run in parallel with:** 135–138, 147

## Goal
Build `web/screens/cash-check-calc.js` (pure, `selfCheck()`) and card `web/screens/cash-check.js`: ATM withdrawals minus recorded cash expenses = unaccounted cash, with prompts and a "log it" action.

## Context (read only these)
- docs/design/cash-check/DESIGN.md
- web/dialogs/ (manual transaction dialog from 087/088)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Allocation oldest-withdrawal-first over the design's look-back window; prompt text "EGP N from <weekday>'s ATM not logged yet" with N rounded per design.
- [ ] "Log it" opens the manual dialog prefilled (cash, EGP, remaining amount); after save the card refreshes.
- [ ] selfCheck: no ATM, expenses > withdrawals, foreign cash ignored or handled per design.
- [ ] Registers its card with one line in web/screens/overview-insights.js (the registry 130 creates); no other edit to overview.js.
- [ ] Gated by `isOn('cash_check')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- DB changes.

## Result
- Added `web/screens/cash-check-calc.js` (pure `cashCheck`, piastre integers, `selfCheck` covers the design's worked example [0,650,1000], order-independence, no ATM, expenses > withdrawals, expense before any withdrawal, float dust, 30-day hiding) and `web/screens/cash-check.js` (card: one query on `v_transactions`, 90 days; foreign cash expenses without EGP value are counted in an info notice; own en/ar table; DOM via `h()`; bar width via CSSOM).
- One line in `web/screens/overview-insights.js` (flag `cash_check`, lazy import: flag off = no import, no query).
- `web/dialogs/manual-transaction.js`: added optional `prefill { amount, date, what }` to `open()` (add mode only). "Log it" calls it; save fires `dataChanged()` so Overview re-renders and the card refreshes.
- CSS appended under `/* ---- 139 ---- */`.
- Checks: `node --check` on all 4 changed JS files; selfCheck passes.
- Needs human click-through: 375/1280 layout, RTL, keyboard/focus, Log it dialog prefill and refresh, Network tab with flag off. Not done: focus return to the next "Log it" after save (page re-renders), no separate empty/loading skeleton state (the card appears when its query resolves, as other cards).
- Verify-141 fix: foreign/rate-pending filter moved into `splitCash` in cash-check-calc.js (card uses it, behaviour same); selfCheck case added (excluded from totals, counted as pending). node --check both + selfCheck pass.
