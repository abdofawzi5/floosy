# 249 — Transactions: filter by one merchant from the hash

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 248 (owner approval)
- **Can run in parallel with:** 245, 246, 247, 250 (different files; 250 only links to `#transactions?merchant=`)

## Goal
`#transactions?merchant=<id>` shows only that merchant's transactions. The filter shows as a removable active-filter chip with the merchant's name. Month behaviour follows DESIGN.md question 7.

## Context (read only these)
- `web/screens/transactions.js`: `blank`, `FILTER_KEYS`, `apply`, `isFiltered`, `URL_KEY`, `render` (the params block, lines 92-120), the active-filter chips
- `web/data.js` `merchantName`
- `docs/design/merchants/DESIGN.md` question 7

## Acceptance criteria
- [ ] A `merchant` hash param:
  - sets a filter `q.eq('merchant_id', id)`;
  - is capped at 200 characters;
  - goes through the client's `eq`, never string-built into a filter.
- [ ] The filter is in `isFiltered`. It shows an active-filter chip labelled with `merchantName(id)`, made with the existing `chipOf`. Removing the chip clears it from the hash.
- [ ] The month behaves as DESIGN.md says (proposal: all months while it is set).
- [ ] An unknown merchant id shows the "No matching transactions" empty state, not an error.
- [ ] Other filters and the existing hash params behave as before.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- A merchant picker inside the Filters sheet (not requested). Any SQL.

## Result
Changed `web/screens/transactions.js` only. `merchant` hash param (capped at 200) sets `f.merchant`; `apply` uses `q.eq('merchant_id', id)` and skips the month filter while set. In `isFiltered`, `FILTER_KEYS`, `sync` (hash), chip via `chipOf` with `merchantName`. Month picker hidden and replaced by an "All months" line (EN+AR). Unknown id gives the existing "No matching transactions" state. `node --test web/tests/`: 227 pass. Not done (not in criteria): header count/total sub-line, Back to Merchants button. Not browser-tested.

Follow-up (design Q7 parts): header sub-line "{n} transactions · EGP total" (merchSum), "Back to Merchants" link to #merchants (chev.pv mirrors in RTL), merchant chip with store icon and "Remove filter: {name}" label via new `removeLabel` option on shared `chipOf` (web/ui.js). Added `store` symbol to web/index.html sprite and web/icons.js UI_ICONS. Web tests 227 pass. Total is the expenses sum (spend_amount) for the merchant; not browser-tested.

- Review 253 fixes: transactions.js merchant count now uses plural forms (EN one/other, AR one/two/few/many).
