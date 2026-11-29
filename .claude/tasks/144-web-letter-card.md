# 144 — Web: monthly letter card

- **Role:** executor
- **Complexity:** normal   → model: sonnet (card from an approved design)
- **Status:** done
- **Depends on:** 124 (approved), 119, 111, 127 (insights registry order)
- **Can run in parallel with:** 143

## Goal
Card `web/screens/letter.js`: shows the stored letter for the selected month from `monthly_letters`.

## Context (read only these)
- docs/design/monthly-letter/DESIGN.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Body rendered with textContent, paragraphs split on blank lines; empty state shows the skill phrase.
- [ ] Registers its card with one line in web/screens/overview-insights.js (the registry 130 creates); no other edit to overview.js.
- [ ] Gated by `isOn('letter')` (web/data.js): flag off = no UI rendered and no extra query sent (check the browser Network tab).
- [ ] Web conventions from docs/ARCHITECTURE.md: own `{en, ar}` string table; DB/bank/user data only via `textContent`/`h()` (never `innerHTML`); no inline styles (CSP); works at 375 px and 1280 px; RTL correct; keyboard reachable with visible focus.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Writing letters.

## Result
Added web/screens/letter.js (card; reuses shared monthPicker over last 12 months; body via textContent, paragraphs split on blank lines; own {en,ar}; empty state phrase + copy; current-month notice; error+retry; lang/dir from stored lang). One registry line in overview-insights.js gated by flag `letter` (module imported and query run only when on). CSS appended under `/* ---- 144 ----*/`. Checked: node --check. Needs human click-through: 375/1280 px, RTL, focus, copy button, Network tab with flag off. Note: design says month column `language`; migration 014 uses `lang`, built on `lang`.

## Decided with the user (2026-11-29)
- The monthly letter is written in the app's current language at generation time (EN or AR); store the language with the letter.
