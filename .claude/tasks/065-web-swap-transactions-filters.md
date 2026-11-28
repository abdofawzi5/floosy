# 065 — Web: transactions filters use the combobox

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** todo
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
