# 094 — Web: Review shows merchant groups

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (needs human click-through)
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
Changed: web/screens/review.js (groups, group card, `assign(ids, cat, rule?)` now the single write path, old `saveRule` removed); CSS appended to web/style.css under `/* ---- 094 ---- */` (chevron, toggle, member rail; the task said review.js only, but CSP forbids inline style and parallel rules allow appended CSS).
Checks: `node --check`, 093 `selfCheck()` passes. No browser.
Skipped: toast line "N other merchants matched the rule too" (status line already warns before save); `rule()` single version not merged with the group rule block (group has its own checkbox/status).
Needs human: expand/collapse, tri-state checkbox, rule validation messages, partial-failure chip, EN/AR, dark, 375/1280.

### Fix after 095
- MAJOR: `rule()` and group rule block merged into one `ruleBlock({g, st, uid, optional, extra})` in `web/screens/review.js`, used by `singleRule` and `groupCard` (single now also enforces the pattern matches the merchant).
- Minors: "N other merchants matched the rule too" toast added (en/ar); group toggle aria-label = Show/Hide merchants + title + counts, updated on toggle; `items.indexOf` replaced by an `idx` Map built in `draw()`; group (and single) `gst` entry deleted after a successful rule save.
- Not done: `layers` icon does not exist in the sprite (`web/index.html`), so the `list` icon stays.
- Checks: `node --check web/screens/review.js`, 093 selfCheck pass. Needs human click-through of single and group rule flows.
