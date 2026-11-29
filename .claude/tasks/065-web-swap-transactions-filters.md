# 065 — Web: transactions filters use the combobox

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done (executor, 2026-11-29; needs human click-through, see Result)
- **Depends on:** 064
- **Can run in parallel with:** 066, 067, 068

## Goal
Replace the four native selects (Show, Category, Account, Tag) in web/screens/transactions.js with the combobox.

## Context (read only these)
- web/screens/transactions.js (select() at ~L117, uses at ~L192-195), web/combobox.js
- Shared rules (all tasks here): no innerHTML, no inline style=, build with h()/ico() from web/dom.js (CSP). EN/AR + RTL, light/dark, targets >= 44px, bottom sheet at 375, popover at 1280. Search matches EN and AR names (name_ar falls back to name).

## Acceptance criteria
- [ ] No `h('select'` left in transactions.js; the local select() helper removed or delegating to combobox.
- [ ] Category and Tag options carry colour dot/icon; "All" and "No tag" entries kept; filter state, reload and URL/state behaviour unchanged.
- [ ] Show (short fixed list) per 063 decision; Category/Account/Tag searchable by EN and AR.
- [ ] Works at 375 (bottom sheet) and 1280, EN/AR, light/dark.

## Out of scope
- Other screens; ui.js (monthPicker is 068).

## Result
- Files changed: `web/screens/transactions.js` only.
  - Imports `combobox` from `web/combobox.js`. `select()` now wraps `combobox({ label, value, options, onChange })` inside the `.field` div. No `h('select'` left.
  - Show: 6 fixed options, select-only (default `searchMin` 7). Category, Account, Tag are searchable (EN and AR via `labelAr`).
  - Category and Tag options carry icon/colour (`color`, `colorHex`); switched-off rows get a `Disabled` chip (new `off` string, EN/AR), kept pickable as before. "All" and "No tag" kept. Filter state, `reload()` and URL params untouched.
  - Account options use `label` only (no `labelAr` in the accounts table).
- Not mine: the working tree already had an uncommitted `palVar(cat?.color, cat?.color_hex)` change in `row()` (L99). It is still there; left as is.
- Checks: `node --check web/screens/transactions.js` ok; `node web/combobox.check.mjs` ok. No browser.
- Needs human click-through: 375 bottom sheet, 1280 popover, EN/AR, light/dark; Category/Tag search with Arabic names; the Disabled chip rendering.
