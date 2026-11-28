# 136 — Web: subscription alerts and cancel candidates

- **Role:** executor
- **Complexity:** normal   → model: sonnet (UI from an approved design)
- **Status:** todo
- **Depends on:** 135, 078 (owns subscriptions.js until done), 111; 119 only for the optional worth_it input
- **Can run in parallel with:** 126–134, 147

## Goal
Show alerts and the cancel-candidates list on Subscriptions (`web/screens/sub-watch.js` mounted from subscriptions.js).

## Context (read only these)
- docs/design/subscription-watch/DESIGN.md
- web/screens/subscriptions.js
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] One extra query (charge dates for subscription merchants) only when the flag is on.
- [ ] Alerts and candidates match the calc; dismiss per design.
- [ ] Gated by `isOn('sub_watch')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Sync changes.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
