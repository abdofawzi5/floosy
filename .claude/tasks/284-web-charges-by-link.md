# 284 — Web: charges dialog lists a subscription's linked transactions

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 271 (approved design, question 5), 282 (view column)
- **Can run in parallel with:** 275, 276, 277, 285
- **Files:** `web/dialogs/subscription-charges.js`

## Goal
Add an option to the existing charges dialog so a linked subscription shows exactly its own transactions.

## Context (read only these)
- `web/dialogs/subscription-charges.js` `open()` (L30-50)
- `docs/design/subscription-category/DESIGN.md` question 5

## Acceptance criteria
- [ ] `open({ linkId, ... })`: when `linkId` is given, the query filters `.eq('subscription_link_id', linkId)` instead of merchant, currency and amount. Without it, behaviour is unchanged.
- [ ] The shared-merchant notice follows the design (dropped or kept for `linkId`).
- [ ] `node --test web/tests/` passes (`subscription-charges.test.mjs`).

## Out of scope
- Any other file.

## Result
- Files changed: `web/dialogs/subscription-charges.js` (only; this task file updated).
- `open({ linkId, ... })`: with `linkId`, query is `.in('kind', …)` + `.eq('subscription_link_id', linkId)`; merchant, currency and amount are not filtered. Without it, the merchant/currency/amount filters run as before.
- Notice: linked rows show the `chHint` hint (info icon, as in prototype) and no shared notice. Unlinked rows keep the shared notice, now with "Link each charge to its subscription to see them here." (EN + AR from prototype `TXT`).
- Also fixed in the same `replaceChildren` call: the old `cond && node` children passed `false` to native `replaceChildren`, which renders the text "false". Falsy children are now filtered out.
- Checked: `node --check` OK. `node --test web/tests/subscription-charges.test.mjs` 4/4 pass; `web/tests/screens-smoke.test.mjs` 94/94 pass. Full `node --test web/tests/` has failures in `review-missing-calc.test.mjs` and `sub-links-calc.test.mjs`, which are not in this file and are being edited by other agents.
- Not done (out of scope): no caller passes `linkId` yet (`web/screens/subscriptions.js`, `review.js`, `review-missing.js` still pass merchant args). Needs the screen tasks (283/285) to pass `linkId` for linked rows. Depends on migration 030 being applied, since the query uses `subscription_link_id` from `v_transactions`.
