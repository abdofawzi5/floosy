# 111 — Web: isOn() helper and the Features panel

- **Role:** executor
- **Complexity:** normal   → model: sonnet (shared helper + one panel from an approved design)
- **Status:** todo
- **Depends on:** 105 (column contract), 110, 077 (owns web/data.js until done)
- **Can run in parallel with:** 106–108

## Goal
Add `isOn(flag)` and the flag list to web/data.js, and the Features tab `web/screens/settings-features.js`.

## Context (read only these)
- web/data.js
- supabase/migrations/012_feature_flags.sql
- docs/design/settings-tabs/DESIGN.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `export const FLAGS` in data.js: the 11 keys (`checkin`, `worth_it`, `letter`, `sub_watch`, `cash_check`, `fees`, `usd_view`, `trip_tags`, `heatmap`, `left_today`, `cash_shortcut`) each with EN/AR name and one-line description; `isOn(key)` reads `cache.settings.features` (sync, after `load()`); unknown key throws in dev (self-check), missing value = off.
- [ ] Features panel lists every FLAGS entry with a switch; toggling updates `settings.features` (whole object, owner update), shows saving/error states, then dispatches `floosy:data-changed`.
- [ ] Before 108 is applied (no column) the panel shows a clear "not available yet" state, not an error.
- [ ] Flag list lives only in data.js; feature tasks never edit the panel.
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Any feature UI.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
