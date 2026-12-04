# 322 — Web: Review card "Looks like <app>?" with Confirm and Not this

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 320 (owner-approved design), 321
- **Can run in parallel with:** none

## Goal
Build the approved design: load candidate charges, show one suggestion per link on Review, and write the link on Confirm or decline on "Not this".

## Context (read only these)
- docs/design/sub-amount-suggest/DESIGN.md (approved)
- web/screens/sub-amount-suggest-calc.js (321)
- web/screens/review-missing.js (`loadMissing`, `missingCards`, `CASES`, `askFrom`), web/screens/review-missing-calc.js (`missing`, `badgeCount`), web/screens/review.js (`draw`)
- web/dialogs/transaction-detail.js lines ~185-195 (the existing link write: source 'manual')
- web/dialogs/ask-one.js (follow-up question) and web/dialogs/subscription-link.js `open()` header comment (create flow, `onClose(newLinkId)`)

## Acceptance criteria
- [ ] `loadMissing` also returns the suggestions. Candidate charges come from `v_transactions` with `subscription_link_source = 'auto'`, `subscription_link_id is null`, `kind in (charge, refund, declined)`, `merchant_id in` the merchants that have 2+ links (no extra request when there are none). Read errors fail the screen the same way as the other reads.
- [ ] The card renders as in the design, using only shared components; any new shared-component option is the one named in the design. No hard-coded text outside the `T` tables; EN + AR.
- [ ] Confirm: one update on `transactions` setting `subscription_link_id = link.id, subscription_link_source = 'manual'` for the item's ids, AND guarded with `.eq('subscription_link_source','auto').is('subscription_link_id', null)` so a charge changed meanwhile is not overwritten. Then `dataChanged()`, toast, reload.
- [ ] "Not this" writes nothing at once; it opens the follow-up question from the design (existing `ask-one.js` dialog, no fork):
  - (a) "It's a new subscription": opens `subscription-link.js` `open()` prefilled from the item (merchant, currency, amount; `linkCount` = the merchant's link count). On `onClose(newLinkId)` with an id: same guarded update with `subscription_link_id = newLinkId, subscription_link_source = 'manual'`. On close without an id: nothing written, the suggestion stays.
  - (b) "Just a normal transaction": same guarded update with `subscription_link_id = null, subscription_link_source = 'manual'` (D10).
  - After (a) or (b) the item does not come back after reload. If the link was created but the charge update fails, the error toast says so and the item stays (Confirm on the new link is not offered: two links at one price give no suggestion), so the owner can retry from the transaction dialog.
- [ ] Busy state blocks double clicks; a failed write shows the error toast and changes nothing on screen.
- [ ] The suggestion card is not counted in `badgeCount`.
- [ ] After Confirm, the charges show under the app on the Subscriptions screen (via `linkedCharges()`), no extra change needed there.
- [ ] `node --test web/tests/` passes; `graphify update .` run.

## Out of scope
- Schema, migrations, RLS, grants, the auto rule R1 (no DB change: the existing column grant on `transactions (subscription_link_id, subscription_link_source)` and owner RLS cover the writes). The Subscriptions screen, the transaction dialog.

## Result
Files: web/screens/sub-amount-suggest.js (new: card H, Confirm, "Not this" flow, guarded `relink`), web/screens/review-missing.js (`loadSuggestions` inside `loadMissing`, H group after D, `missingCards` draws H), web/screens/review-missing-calc.js (`badgeCount` skips H), web/dialogs/ask-one.js (`skipLabel`), web/dialogs/subscription-link.js (soft same-price warning, create mode, re-checks on price/currency edit; reads the merchant's links itself), web/style.css (`.sa-*`).
Checked: `node --test web/tests/` 371 pass; `node --check` on changed files; `graphify update .`. Not run in a browser; no new test (UI wiring only, calc has its own tests from 321).
Notes: the "Created {app}" toast uses the merchant name (the new link's name is not returned by the dialog). Focus-after-removal from the design is left to the screen re-render. Continue shows no aria-busy (ask-one only disables it). Candidate read has no paging (Supabase default row cap).

### Review fixes (324)
Focus after a write (`focusAfter` in sub-amount-suggest.js: next Confirm, else previous, else h1; failed Confirm refocuses that button), candidate read paged with `.range()` + `order('id')` in review-missing.js, `subscription-link.js` `onClose(id, name)` so the toast uses the new link's name, stray `String()` reverted, `aria-busy` on ask-one save. Tests added in web/tests/sub-amount-suggest.test.mjs. `node --test web/tests/`: 399 tests, all pass.
