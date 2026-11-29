# 157 — Web: fees card

- **Role:** executor
- **Complexity:** normal   → model: sonnet (card from an approved design)
- **Status:** done (needs browser click-through)
- **Depends on:** 151 (approved), 156 (or 152 alone if no DB change), 111, 144 (insights registry order)
- **Can run in parallel with:** 147–149

## Goal
Card `web/screens/fees.js`: fees by month and type, FX costs if computable.

## Context (read only these)
- docs/design/fees/DESIGN.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Numbers match the views on made-up checks.
- [ ] Registers its card with one line in web/screens/overview-insights.js (the registry 130 creates); no other edit to overview.js.
- [ ] Gated by `isOn('fees')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Parser.

## Result
Files: web/screens/fees.js, web/screens/fees-calc.js (pure + selfCheck), registry line in web/screens/overview-insights.js (before worth_it), CSS appended under `/* ---- 157 ---- */`. Flag `fees` already existed in FLAGS. Flag off = module never imported, no query. One query: v_monthly_totals (month, fees_egp, fee_count) last 6 months; fees never added to totals. Reuses card/chip/notice/.bar classes. Checks: node --check on all changed JS, fees-calc selfCheck passes.
Not built: loading/retry states (like other cards, card appears once loaded; error shows role=alert notice without retry). By-type shows one hard-coded instalment row (only type in data; no fee_type column). Month = current Cairo month, not tied to month picker.
Click-through needed: 375 and 1280 px, RTL (Arabic), dark theme, empty state (0 fee rows live now), flag off (Network tab shows no fees query), keyboard/focus.

## Decided with the user (2026-11-29)
- Fees count in spending totals AND get their own card. If 150 finds no SMS that shows FX costs, show bank fees only and say so on the card.

### Follow-up fix 2026-11-29 (review 158)
- fees.js: removed "By type" block and by_type/instalment keys (EN+AR) until a fee_type column exists; fees-calc.js had no by-type code.
- Empty state now tests the 6-month total/count, not only the current month (text now says "last 6 months").
- Loading (stateLoading) and error with "Try again" (stateError, shared in ui.js). render() now returns the card at once and fills itself.
- selfCheck: added fee_count null case.
- Checks: node --check both files, selfCheck ok, node --test web/tests/ 32 pass. Not browser-checked.
- Note: `.fees .fees-type` CSS in style.css (line ~725) is now unused; not touched (outside scope).
