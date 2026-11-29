# 079 — Web: show merchant display names in Transactions, Review and transaction detail

- **Role:** executor
- **Complexity:** simple   → model: haiku (swap one text value in three files)
- **Status:** done
- **Depends on:** 077, 065 (owns transactions.js), 066 (owns review.js), 032 (creates transaction-detail.js)
- **Can run in parallel with:** 078

## Goal
Where a merchant id is shown to the owner, show `merchantName(id)` from web/data.js instead.

## Context (read only these)
- web/data.js (`merchantName`)
- web/screens/transactions.js (`row()`, title at ~L93: `x.merchant_id || x.description || kindName`)
- web/screens/review.js (merchant heading at ~L84)
- web/dialogs/transaction-detail.js (merchant title)

## Acceptance criteria
- [ ] transactions.js: title uses `merchantName(x.merchant_id) || x.description || kindName`. Search query unchanged (still matches the raw id; name search is out of scope).
- [ ] review.js: heading shows the name; the raw id stays visible as secondary text when it differs, because rules match the raw id. The rule pattern prefill, checkbox `aria-label` source data and all `merchant_id` writes stay on the raw id.
- [ ] transaction-detail.js: title shows the name.
- [ ] All via `textContent`; names `dir="auto"`, raw ids `dir="ltr"`.
- [ ] Only these three files changed; no new UI strings.

## Out of scope
- Subscriptions (078). Search or filter by name.

## Result
- Files changed (3): web/screens/transactions.js, web/screens/review.js, web/dialogs/transaction-detail.js.
- transactions.js: `title` = `merchantName(x.merchant_id) || x.description || kindName`; name span `dir="auto"`. Search query untouched.
- review.js: h3 shows `merchantName(r.merchant_id)` (`dir="auto"`); raw id shown as `muted` `dir="ltr"` span only when the name differs. Rule prefill, checkbox aria-label and all `merchant_id` writes still use the raw id.
- transaction-detail.js: title already used `merchantName`; added `dir="auto"` to the name `strong`.
- Checks: `node --check` (ESM) on all three files passes. No browser; click-through not done (needs human check: a merchant with a display_name in Transactions, Review and the detail dialog; a merchant without one shows its id).
- No new UI strings. Ponytail: nothing skipped.
