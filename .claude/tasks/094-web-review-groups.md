# 094 — Web: Review shows merchant groups

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 093, 066 and 079 (both edit review.js first)
- **Can run in parallel with:** 083, 084, 085, 086, 087

## Goal
Render 093's groups in `web/screens/review.js` per the 092 design; group assign uses the existing bulk path; optional rule uses the existing rule insert.

## Context (read only these)
- web/screens/review.js, web/screens/review-groups.js, web/combobox.js, web/data.js (`merchantName`)
- docs/design/review-groups/DESIGN.md

## Acceptance criteria
- [ ] Groups collapsed by default with title, count and total; expand/collapse is a button with `aria-expanded`; singles render as before.
- [ ] Group assign updates every member through the same code as "Assign to selected" (no second update path); success toast and refresh as today.
- [ ] Rule option: prefilled with `rulePattern`, editable; saving is blocked with a message if the pattern no longer matches every member; one `rules` insert, then assign.
- [ ] Existing per-merchant assign, make-rule, select-all and bulk bar still work, including inside an expanded group.
- [ ] Raw ids stay the write and rule source; names shown via `merchantName()`; textContent only; EN/AR, light/dark, 375 and 1280.
- [ ] `selfCheck()` from 093 still passes; only review.js changed.

## Out of scope
- DB changes.

## Result
<!-- Filled by the agent when done. -->
