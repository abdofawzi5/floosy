# 283 — Web: Subscriptions screen loads stored links, shows the category chip

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 276, 284 (charges dialog option)
- **Can run in parallel with:** 277, 285
- **Files:** `web/screens/subscriptions.js`

## Goal
Wire the screen to the stored-link calc and show each subscription's category.

## Context (read only these)
- `docs/design/subscription-category/DESIGN.md` (row part)
- `web/screens/subscriptions.js` `render()` (L132-156: the queries), `line()` (L49-75: chips, the charges button)
- `web/screens/sub-links-calc.js` (from 276), `web/dialogs/subscription-charges.js` `open()` (from 284)

## Acceptance criteria
- [ ] `render()` adds one query: `v_transactions` with `id, merchant_id, occurred_at, currency, amount, kind, subscription_link_id`, filtered by `subscription_link_id` not null. It runs in parallel with the existing queries and goes into `matchLinks(data, links, linkedTx)`.
- [ ] Each row shows `categoryChip` of `subCategory(...)` where the design puts it; no copy of chip markup.
- [ ] The charges button passes `linkId` for rows with a link (284); unlinked rows keep the merchant filter.
- [ ] Chip order and states follow the design (Failing > Probably stopped > Price differs > No charge > Not linked, unless the design changed them).
- [ ] `node --test web/tests/` passes (screens smoke).

## Out of scope
- The calc (276), dialogs (277, 284, 285).

## Result
- Files: `web/data.js` (new `linkedCharges()`: `v_transactions` charges with a link, limit 5000), `web/screens/subscriptions.js`, `web/screens/overview.js`, `web/screens/overview-calc.js` (`renewalsToCome(..., rate, linkedTx = [])`), `web/screens/review-missing.js`, `web/screens/review-missing-calc.js` (`missing({..., linked})`), `web/tests/review-missing-calc.test.mjs` (fixtures: sub `last_charge`, linked tx).
- Subscriptions: linked query in the parallel load; `categoryChip(category(subCategory(L, merchant)))` on its own meta line (only rows with a link); charges button passes `linkId`; copy "Last linked charge", "Not linked to a subscription" (EN+AR); link-only rows show "Last charge A . date".
- `review-missing.js` charges button passes `linkId: r.link?.id`. `review.js` opens charges for unassigned merchants only (no link): unchanged.
- Checked: `node --test web/tests/` 276 pass, 0 fail; `node --check` on edited screens OK. Not run in a browser; needs migration 030 applied (`subscription_link_id` on `v_transactions`) or the screens' load fails.

## Added by main 2026-12-02 (from 276 result)
- Scope also covers every caller of `matchLinks(subs, links)`: `web/screens/review-missing-calc.js`, `web/screens/overview-calc.js`, `web/screens/subscriptions.js`. Each must load the linked transactions (charges only) and pass them as the 3rd argument. Update the `review-missing-calc` test fixtures. `node --test web/tests/` must be 0 fail.
- Also pass `linkId` to `subscription-charges` `open()` from every caller that opens it for a linked row: `web/screens/subscriptions.js`, and `review.js` / `review-missing.js` if they open it for linked rows (from 284 result).


### Follow-up (review 279 fixes)
- subscription-link.js: open() takes linkCount; D8 notice = !link && linkCount>=1; D7 hint = link && linkCount===1. subscriptions.js passes per-merchant link counts (linkCounts map set per render).
- data.js linkedCharges ordered newest first, with a shortcut comment on the row cap. transaction-detail.js selects only id, name, plan, logo_data, merchant_id from subscription_links.
