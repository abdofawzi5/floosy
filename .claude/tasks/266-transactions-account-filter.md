# 266 — Transactions: account filter like the merchant filter

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 257 (owner approval, question 6), 263 (`accountName`)
- **Can run in parallel with:** 262, 264, 265, 267

## Goal
`#transactions?account=<id>` (the hash param already exists) behaves as DESIGN.md question 6 says, like task 249 did for `merchant`: all months while set, a removable chip with the account name, "Back to Accounts", and the count/total sub-line. Account labels in the Filters sheet use `accountName`.

## Context (read only these)
- `web/screens/transactions.js`: `blank`, `FILTER_KEYS`, `apply` (line ~41: month vs merchant), `isFiltered`, `URL_KEY`, `render` params block (~lines 92-104), the merchant chip / Back link / `merchSum` code from 249
- `web/data.js` `accountName`; `.claude/tasks/249-transactions-merchant-filter.md` Result
- `docs/design/accounts/DESIGN.md` question 6

## Acceptance criteria
- [ ] With `account` set: `q.eq('account_id', id)` through the client (never string-built), id capped at 200 chars; the month filter follows DESIGN.md (proposal: all months, month picker replaced like the merchant case).
- [ ] Chip via the existing `chipOf` labelled `accountName(id)`; removing it clears it from the hash. "Back to Accounts" goes to `#accounts` (RTL-safe chevron like 249).
- [ ] Shared logic with the merchant case is reused (one helper for "all-months filter"), not copied.
- [ ] Filters sheet account options use `accountName` (Cash shows as Cash/نقدي).
- [ ] Unknown account id shows "No matching transactions", not an error. Merchant filter and other params behave as before.
- [ ] Tests pass: `node --test web/tests/`.

## Out of scope
- An account picker change beyond labels. Any SQL.

## Result
Changed `web/screens/transactions.js` (shared `allMonths(f)` for merchant or account; account id capped at 200; `card` chip via `chipOf` with `accountName`; Back link and note switch between Merchants and Accounts; Filters sheet uses `accountName`) and added one test in `web/tests/screens-smoke.test.mjs`. `node --test web/tests/`: 252 pass. Notes: the Filters-sheet account picker also switches to all months (same rule); unknown id gives the existing "No matching transactions" (design's account-specific empty text not added, task says no-match).
