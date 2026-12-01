# 252 — Test: Merchants tab, Transactions merchant filter, merge dialog

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 249, 250, 251
- **Can run in parallel with:** none

## Goal
Add unit and smoke tests for the new web code, using made-up data only.

## Context (read only these)
- `web/screens/merchants-calc.js`, `web/screens/merchants.js`, `web/dialogs/merchant-merge.js`, `web/screens/transactions.js` (the `merchant` param)
- `web/tests/screens-smoke.test.mjs`, `web/tests/subscription-charges.test.mjs` (the existing mock-db style)

## Acceptance criteria
- [ ] `web/tests/merchants-calc.test.mjs`:
  - search by name and by descriptor, Arabic included;
  - each sort key;
  - ties;
  - merchants with 0 transactions.
- [ ] Smoke tests:
  - the Merchants screen renders rows, empty and error states in EN and AR;
  - a row tap goes to `#transactions?merchant=…`;
  - Transactions with `merchant=` calls `eq('merchant_id', id)` and shows the chip.
- [ ] Merge dialog tests:
  - fewer than 2 merchants blocks confirm;
  - confirm makes exactly one `rpc('merge_merchants', …)` call with the right args;
  - on RPC error the dialog stays open with the error banner.
- [ ] `node --test web/tests/` passes. Result gives the pass count.

## Out of scope
- SQL tests (245). Changing production code. A bug found goes back to its task.

## Result
Added 10 tests at the end of `web/tests/screens-smoke.test.mjs` (mock DOM + stubbed db.from/db.rpc, made-up merchants Alpha Shop, Beta Cafe, Gamma Mart):
- Merchants: failed category save reverts the picker to the old value, toasts "Couldn't save", sends update({category_id}); success keeps the value.
- Merge dialog: 1 merchant means aria-disabled=true, hint shown, no links read; confirm step has "This cannot be undone." and the known-limit line; double click gives exactly one rpc('merge_merchants', {keep, merge:[...]}); rpc error (and thrown rpc) keeps dialog open with banner and re-enables button, retry works; failed links read stays on the choose step with banner; Back works.
- Transactions: merchant= calls eq('merchant_id') and no month filter, chip with remove label, Back to Merchants visible, month picker hidden, note shown; without merchant the month filter applies and chip/Back are hidden.
Run: `node --test web/tests/` 241 pass, 0 fail. `python3 -I -m unittest discover mac-sync/tests` OK.
Needs a browser (verifier): real focus moves (back/go focus), popover/bottom-sheet comboboxes, the button's disabled look, Arabic RTL layout and plural text, and the Back link and month note layout.
Not covered: AR rendering of the new screens (lang is not switched in the mock).
Observation (not a failure): confirm button text passes the dead-merchant count as {k} (`tr('go', { k: dead.length })`), so it reads "Merge and delete 1", not the kept name. Check against design 248.

### Follow-up (254 findings)
Added 2 calc tests (Arabic alef-fold search, tie order by name for every sort) and 6 smoke tests (Merchants rows/tap to encoded `#transactions?merchant=`/dimmed-last row, empty state, error state with working Try again, Arabic via setLang('ar'), unknown merchant in Transactions shows "No matching transactions", merge success dispatches floosy:data-changed once). `node --test web/tests/`: 249 pass, 0 fail. No production bug found.
