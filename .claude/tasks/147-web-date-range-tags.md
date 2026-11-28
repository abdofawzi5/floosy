# 147 — Web: date ranges on tags in Settings → Tags

- **Role:** executor
- **Complexity:** normal   → model: sonnet (UI from an approved design)
- **Status:** todo
- **Depends on:** 125 (approved), 119 (015 live), 110 (owns settings-tags.js), 111
- **Can run in parallel with:** 126–141

## Goal
Add range add/edit/delete to `web/screens/settings-tags.js`; lists show range tags through v_transactions as any other tag.

## Context (read only these)
- docs/design/date-range-tags/DESIGN.md
- web/screens/settings-tags.js
- supabase/migrations/015_*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] since ≤ until enforced in the form and by the DB; errors shown; `floosy:data-changed` dispatched after save.
- [ ] Gated by `isOn('trip_tags')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Other tabs.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
