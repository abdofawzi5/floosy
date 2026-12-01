# 276 — Web calc: Subscriptions rows from stored links (replace amount matching)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (callers still on 2-arg matchLinks, see Result)
- **Depends on:** 271 (owner-approved design, D12), 282 (view columns)
- **Can run in parallel with:** 275, 277, 284, 285 (different files)
- **Files:** `web/screens/sub-links-calc.js`, `web/screens/sub-summary-calc.js` (only if `plan()` or the status helpers need a field)

## Goal
`matchLinks` stops matching links to detected rows by amount. It uses the stored transaction links instead, so the DB is the one source of truth.

## Context (read only these)
- `docs/design/subscription-category/DESIGN.md` (question 4, D12)
- `web/screens/sub-links-calc.js` (current `matchLinks` and its output shape: `rows` with `link`, `differs`, `shared`; `orphans`)
- `web/screens/sub-summary-calc.js` (consumers: `plan`, `costs`, `STOPPED`, `FAILING`, `priceUp`, `needsLook`)

## Acceptance criteria
- [ ] New signature `matchLinks(subs, links, linkedTx)`. `linkedTx` holds the rows `{ id, merchant_id, occurred_at, currency, amount, kind, subscription_link_id }` that have a link. The output keeps the same shape, so `sub-summary-calc.js` and the screen still work.
- [ ] A detected row gets link L when the transaction of its last charge (same merchant, Cairo date = `last_charge`, amount, currency) is linked to L (D12). Amount is used here only to identify that one charge, never to compare link price with charge price.
- [ ] Each link has:
  - `differs` = the last linked charge's amount is not the link amount (same currency);
  - orphan ("No charge") = no linked transaction;
  - a link with linked charges but no detected row becomes a row with its last charge and no status.
- [ ] `shared` = the merchant has more than one link (unchanged meaning).
- [ ] One pure function `subCategory(link, merchant)` returns the subscription's category per D1, and the screen uses it for the chip.
- [ ] No `key(merchant, currency, amount)` matching of links to rows is left.
- [ ] `node --test web/tests/` passes (update the existing `sub-links-calc.test.mjs` cases to the new input; new cases in 278).

## Out of scope
- Screen wiring (283). Dialogs.

## Result
Files: `web/screens/sub-links-calc.js` (rewritten; exports `matchLinks(subs, links, linkedTx)` and `subCategory(link, merchant)`), `web/tests/sub-links-calc.test.mjs` (new cases). `sub-summary-calc.js` untouched (shape unchanged).
Rule: row keeps link L if a linked tx matches its (merchant, Cairo day = last_charge, currency, amount); if several rows map to one link, newest last_charge keeps it. Links with linked tx but no row become rows (last charge, no status, `differs` from link price); links with no linked tx stay `orphan` rows. `linkedTx` defaults to `[]`.
Checked: `node --test web/tests/` -> 271 pass, 4 fail. All 4 are in `review-missing-calc.test.mjs`: `review-missing-calc.js` (and `overview-calc.js`, `subscriptions.js`) still call `matchLinks(subs, links)` without `linkedTx`, so no link ever matches. Outside this task's files: those callers must load linked transactions and pass them (283 wiring), and the review-missing fixtures need `linkedTx`. `subscriptions.js` also needs `subCategory` for the chip (283).
Follow-up: matchLinks now counts only kind 'charge' linked transactions everywhere (last charge, differs, link-only rows, 'has charges'); refund/declined ignored. Test added; fixtures use kind 'charge'.
