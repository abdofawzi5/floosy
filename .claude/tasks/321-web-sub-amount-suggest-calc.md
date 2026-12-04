# 321 — Web: pure calc for amount-match subscription suggestions

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none (rules fixed by the planner; see 320 Background)
- **Can run in parallel with:** 320

## Goal
Add a pure function that, from subscription links and unlinked charges, returns one suggestion per link whose currency and amount uniquely match charges of a merchant with several links.

## Context (read only these)
- .claude/tasks/320-design-sub-amount-suggest.md (Background: the rules)
- web/screens/review-suggest-calc.js and web/screens/review-missing-calc.js (style of pure calc files: no DOM, no fetch, header comment)
- supabase/migrations/028_subscription_link_tx.sql, top comment (R1, sources, D10)

## Acceptance criteria
- [ ] New file `web/screens/sub-amount-suggest-calc.js`, no DOM, no fetch, exports `amountSuggestions(links, txs)`.
  - `links`: subscription_links rows (`id, merchant_id, currency, amount, ...`). `txs`: rows `{ id, merchant_id, occurred_at, currency, amount, kind, subscription_link_id, subscription_link_source }`.
  - Returns `[{ link, txIds, count, first, last }]` (`first`/`last` = min/max `occurred_at`), sorted by link name then id; empty array when nothing matches.
- [ ] Only merchants with 2+ links. Only txs with `kind` in charge/refund/declined, source `'auto'`, link null. A tx matches a link when merchant, currency and amount are equal; amount compared as numbers (`Number('42.99') === 42.99`; PostgREST may send numeric as string). Exactly one matching link -> suggestion; 0 or 2+ -> skipped.
- [ ] A link with null amount or currency never matches.
- [ ] Single-link merchants produce nothing (R1 already handles them).
- [ ] `node --test web/tests/` still passes (tests for the new file come in 323).

## Out of scope
- UI, data loading, writes. Any change to review-suggest-calc.js (that is the category suggestion).

## Result
Added `web/screens/sub-amount-suggest-calc.js` (`amountSuggestions`). `node --test web/tests/`: 371 pass. Smoke-checked a string amount match by hand; unit tests come in 323. Note: `first`/`last` compare `occurred_at` as ISO strings (fine for timestamptz ISO output).
