# 126 — Web: weekly check-in screen

- **Role:** executor
- **Complexity:** normal   → model: sonnet (screen from an approved design)
- **Status:** done (needs human click-through)
- **Depends on:** 120 (approved), 119 (columns live), 111, 088 (last edit to web/app.js and the manual dialog)
- **Can run in parallel with:** 130–132, 135, 147

## Goal
Build the check-in: `web/screens/checkin.js`, pure `web/screens/checkin-calc.js` (week window, card order, streak, summary; `selfCheck()`), `web/checkin.css`, route `#checkin` and entry point per design.

## Context (read only these)
- docs/design/checkin/DESIGN.md
- web/app.js (SCREENS, NAV)
- web/screens/review.js (category set pattern)
- supabase/migrations/013_*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Cards for every transaction of the past week (design's week rule, Cairo time); confirm, change category (merchant or override as Review does), toggle tag — each one tap, saved immediately, undo for the last action.
- [ ] When `worth_it` is on, each card also shows 👍/👎 that sets `transactions.worth_it`.
- [ ] Finishing writes/updates the `checkins` row; streak = consecutive completed weeks; summary shows counts and week spend (and 👎 total if `worth_it` on).
- [ ] Gated by `isOn('checkin')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Transaction detail (127).

## Result
Files: new `web/screens/checkin.js`, `web/screens/checkin-calc.js` (weekWindow, cardOrder, streak, summary, selfCheck), `web/rating.js` (shared worth-it toggle, reusable by 127); edited `web/app.js` (route `#checkin`, sidebar item only when flag on, via refreshBadge), `web/data.js` (flag label/desc now Weekly check-in, EN+AR), CSS appended to `web/style.css` under `/* ---- 126 ---- */` (rules said append there, not a separate checkin.css).
Checked: `node --check` on all changed JS, `checkin-calc.js` selfCheck passes, `web/data.check.mjs` passes. Flag off: screen redirects to #overview before any query. Finish = insert, then update on 23505 (no upsert, per review 118).
Decisions/gaps: Change sets the transaction's `category_override` (like the detail dialog), not the merchant category. Sprite has no thumbs/flame icons, so rating uses check/x icons plus text and sparkle for streak (index.html not in scope). Not built: Overview prompt card and "Due" dot (overview.js, not listed), regret card in summary, Transactions Rating filter. A failed tag toggle shows the error but the chip keeps its tapped look until the next redraw.
Needs human: click-through at 375/1280 px, RTL, keyboard focus, Network tab with flag off.
