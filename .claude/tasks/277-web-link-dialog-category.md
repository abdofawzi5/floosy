# 277 — Web: category picker in the subscription link dialog (+ shared category options helper)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 271 (owner-approved design), 272 (column name)
- **Can run in parallel with:** 275, 276, 284. Not with 285: both edit or use `data.js`; run 277 first.
- **Files:** `web/dialogs/subscription-link.js`, `web/data.js`, `web/screens/merchants.js`, `web/dialogs/transaction-detail.js` (only the category options line)

## Goal
The owner sets or clears a subscription's category in the link dialog with the shared `combobox`. Category options are built in one place.

## Context (read only these)
- `docs/design/subscription-category/DESIGN.md` (dialog part)
- `web/dialogs/subscription-link.js` (fields L40-60, save L95-105)
- The same category-to-option mapping exists today in `web/screens/merchants.js` L36 and `web/dialogs/transaction-detail.js` L82
- `web/combobox.js`, `web/data.js` `pickable`, `userCategories`, `category`

## Acceptance criteria
- [ ] One exported helper in `web/data.js` maps categories to combobox options; merchants, transaction detail and the link dialog all use it, and merchants and transaction detail behave as before.
- [ ] The dialog has a category `combobox` with the D3 empty choice (label per design, EN/AR, with the merchant's category name), the help line, and the switch if the owner chose R2.
- [ ] Save sends `category_id` (null for the empty choice) on insert and update; nothing is written when the value changes; after saving, the dialog's existing `dataChanged` call runs.
- [ ] An existing link shows its saved category; disabled categories are hidden unless already set.
- [ ] `node --test web/tests/` passes.

## Out of scope
- Subscriptions rows (276/283), transaction assignment (285).

## Result
Files: web/combobox.js (option `logo`/`sub`, drawn by shared avatar), web/data.js (`categoryOptions`), web/screens/merchants.js, web/dialogs/transaction-detail.js (use helper), web/dialogs/subscription-link.js (category combobox, D3 empty choice EN/AR, help line, `category_id` on insert/update).
Checked: `node --test web/tests/` 275 pass. Not browser-checked; migration 028 not applied, so saving a category fails until it is.
Skipped (not in acceptance): separator after empty choice, D7 hint, D8 notice, Remove hint, R2 switch (design chose R1: none). Option `logo` has no test. Avatar size `sm` depends on existing CSS.
Follow-up: added D7 hint (existing link, merchant not shared), D8 warn notice (unlinked row whose merchant is shared), Remove hint (existing link), EN+AR, via existing hint class and shared notice; `.avatar.sm` 24px rule in web/style.css. Remove hint omits the design's "Undo restores them" and Undo-after-Remove is not built (needs DB support). D8 trigger is `!link && row.shared`: the dialog cannot see links of a merchant when adding with no charge. Tests 275 pass.


### Follow-up (review 279 fixes)
- subscription-link.js: open() takes linkCount; D8 notice = !link && linkCount>=1; D7 hint = link && linkCount===1. subscriptions.js passes per-merchant link counts (linkCounts map set per render).
- data.js linkedCharges ordered newest first, with a shortcut comment on the row cap. transaction-detail.js selects only id, name, plan, logo_data, merchant_id from subscription_links.
