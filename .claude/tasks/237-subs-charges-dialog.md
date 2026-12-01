# 237 — Subscriptions: charges control and charges dialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** verified in code (243); owner live check pending
- **Depends on:** 235, 236 (same file `subscriptions.js`), 234 (approval)
- **Can run in parallel with:** 238, 239, 240

## Goal
Each Subscriptions row gets the approved control that opens a dialog. The dialog lists that subscription's bank charges, built from the shared transaction row (235). It does not clash with the row tap (link dialog) or the pencil (rename).

## Context (read only these)
- `docs/design/subs-review-missing/DESIGN.md` section 1 (approved), the prototype
- `web/screens/subscriptions.js` `line()`
- `web/dialogs/merchant-edit.js` (dialog pattern to follow), `web/ui.js` (`openDialog`, `dialogShell`, states), the 235 component
- `v_transactions` columns, as read in `web/screens/transactions.js`

## Acceptance criteria
- [ ] New `web/dialogs/subscription-charges.js` exports `open(...)`. It takes the row's `merchant_id`, `currency`, amount and `shared` flag, and has no screen-specific text.
- [ ] Charges come from one `v_transactions` query, filtered by the DESIGN.md rule: `merchant_id` + `currency`, plus `amount` for a shared merchant, with the approved kinds. Newest first, with a sane limit. The query is never built by string concatenation of the merchant id.
- [ ] Dialog states: loading, empty and error with retry. A total line, if DESIGN.md has one.
- [ ] The control is its own button. Its aria-label names the subscription, and its touch target is at least 44px. Clicking it does not also open the link dialog. The row tap and the pencil still behave as before.
- [ ] Orphan links (no `merchant_id`) behave as DESIGN.md says.
- [ ] EN/AR, RTL and dark mode match the prototype. Focus goes back to the control when the dialog closes.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Editing charges from this dialog, unless DESIGN.md says so.

## Result
Done. Files: `web/dialogs/subscription-charges.js` (new, `open({merchantId, currency, amount, shared, name})`), `web/tx-row.js` (added `showDate`; no `onClick` now renders a plain row), `web/screens/subscriptions.js` (receipt button between row and pencil, no button for orphans), `web/style.css` (`.sub2-chg`, `.ch-total`), `web/index.html` (`i-receipt` icon).
Query: one `v_transactions` select, `.eq` merchant_id and currency, `.in` kinds charge/declined, `.eq` amount when shared, newest first, limit 24 with exact count ("Showing the latest 24 of n"). Declined: chip, struck amount, not in total.
Checked: `node --test web/tests/` 205 pass. Not checked in a browser (no live run).
Note: "Total paid" sums the listed (latest 24) paid charges only; marked as a shortcut in code. Focus return to the control comes from `openDialog`.

Fixes for 242: `web/dialogs/subscription-charges.js` now labels the total "Total of the latest {n}" (AR: "إجمالي آخر {n}") when count > 24, else "Total paid"; shortcut comment removed; no sum query. New `web/tests/subscription-charges.test.mjs` tests both labels in EN and AR. `node --test web/tests/` passes.

## Verification (243, verifier, 2026-12-01)
- Criterion 1 PASS: web/dialogs/subscription-charges.js:23 `open({ merchantId, currency, amount, shared, name })`; dialog text is its own, no screen text.
- Criterion 2 PASS: query chain at subscription-charges.js:28-31: `.eq('merchant_id')`, `.eq('currency')`, `.in('kind', ['charge','declined'])`, `.eq('amount')` only when shared, order occurred_at desc, id desc, `.limit(LIMIT=24)`. Values go through the client builder, no string concatenation. Tests: web/tests/screens-smoke.test.mjs:345-368.
- Criterion 3 PASS in code: stateLoading (line 29), stateEmpty (line 33), stateError with onRetry (line 32), total line `.ch-total` (line 37).
- Criterion 4 PASS in code: separate `.sub2-chg` button (subscriptions.js:73-74) is a sibling of the row, so no click bubbling; `.sub2-chg` 44x44 (web/style.css:479); aria-label and title set. Row tap and pencil unchanged.
- Criterion 5 PASS: orphan has no button (`!r.orphan && mid &&`, subscriptions.js:73).
- Criterion 6 owner live check pending: EN/AR, RTL, dark mode, focus back to the control on close.
- Criterion 7 PASS: `node --test web/tests/` 221 pass.
- 242 fixes checked: total label "Total of the latest n" when count > 24 (subscription-charges.js:10-12, 19 list), tests web/tests/subscription-charges.test.mjs:15-26 pass.
