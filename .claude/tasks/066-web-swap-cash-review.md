# 066 — Web: cash-expense dialog and Review use the combobox

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (needs human click-through)
- **Depends on:** 064
- **Can run in parallel with:** 065, 067, 068

## Goal
Replace the category select in web/dialogs/cash-expense.js (~L75) and the per-row category select in web/screens/review.js (~L42) with the combobox.

## Context (read only these)
- web/dialogs/cash-expense.js, web/screens/review.js, web/combobox.js
- Shared rules (all tasks here): no innerHTML, no inline style=, build with h()/ico() from web/dom.js (CSP). EN/AR + RTL, light/dark, targets >= 44px, bottom sheet at 375, popover at 1280. Search matches EN and AR names (name_ar falls back to name).

## Acceptance criteria
- [ ] No native select left in either file; selected value, "Choose…" placeholder, validation and save payloads unchanged (category_override).
- [ ] Inside the cash dialog the open list stacks above the dialog (focus trap and Esc close only the list first, then the dialog).
- [ ] Review: many rows each have a combobox; bulk assign and select-all still work; only one list open at a time.
- [ ] Disabled categories are not offered (as before). EN/AR, light/dark, 375 and 1280.

## Out of scope
- settings-catalog.js, ui.js, data.js.

## Result
Files: web/dialogs/cash-expense.js, web/screens/review.js, web/style.css (appended /* ---- 066 ---- */, sr-only label in .rv/.bulk).
- Both selects replaced by combobox (options: icon/color, EN/AR names, disabled hidden unless current). Old preview chip dropped (trigger shows icon+colour). Validation: aria-invalid on trigger (cash trigger id c-cat). Cash field has no separate label (combobox label shows it).
- Checked: node module syntax check on both files; no `<select` left.
- Needs human: stacking/Esc inside cash dialog, one-open-at-a-time in Review, 375/1280, AR/RTL, dark.
- Note: Review draw() rebuilds rows on checkbox toggle; an open list is dropped then (its document pointerdown listener lingers until next outside click; harmless).
