# 068 — Web: month picker label opens a combobox

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (needs human click-through)
- **Depends on:** 064, 054 (054 owns web/ui.js)
- **Can run in parallel with:** 065, 066, 067

## Goal
In web/ui.js monthPicker(), keep prev/next arrows but make the month label a combobox trigger listing all months (newest first, no search box). Used by Overview and Transactions.

## Context (read only these)
- web/ui.js (monthPicker ~L63), web/combobox.js, web/screens/overview.js, web/screens/transactions.js (callers: do not edit)

## Acceptance criteria
- [ ] Signature `monthPicker(months, current, onChange)` unchanged; arrows and the list stay in sync; prev/next disabled at the ends.
- [ ] Month labels localized (EN/AR); aria-live announcement kept.
- [ ] 375 bottom sheet, 1280 popover, RTL, light/dark; keyboard works.

## Out of scope
- Callers; data.js; color-utils.js.

## Result
- Files: web/ui.js (monthPicker uses combobox, newest first, searchMin Infinity, sr live region), web/style.css (/* ---- 068 ---- */).
- Checked: node --check ui.js. Needs human check: 375 sheet, 1280 popover, RTL, dark, keyboard, arrows/list sync.
- Note: `.month .lbl` css (style.css L121) now unused; left alone.
