# 127 — Web: "worth it?" in transaction detail and the regret card

- **Role:** executor
- **Complexity:** normal   → model: sonnet (small additions from an approved design)
- **Status:** todo
- **Depends on:** 126, 088 (last owner of transaction-detail.js), 139 (insights registry order)
- **Can run in parallel with:** 135, 136, 147

## Goal
Add 👍/👎 to the transaction detail dialog and a monthly "regret spending" card (`web/screens/regret.js`) reading `v_monthly_regret`.

## Context (read only these)
- docs/design/checkin/DESIGN.md
- web/dialogs/transaction-detail.js
- web/screens/overview-insights.js (from 130)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Detail dialog: 👍/👎 toggle (tap again clears to null), saved immediately, accessible names "Worth it" / "Not worth it".
- [ ] Regret card: month × category list from `v_monthly_regret`, mounted where the design says (check-in summary and Overview). Registers its card with one line in web/screens/overview-insights.js (the registry 130 creates); no other edit to overview.js.
- [ ] Gated by `isOn('worth_it')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Check-in screen logic.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
