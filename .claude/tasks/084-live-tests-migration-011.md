# 084 — Update rls_check.sql and views_check.sql for migration 011

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security tests: never below sonnet)
- **Status:** todo
- **Depends on:** 083, 073 (073 edits the same two files for 010)
- **Can run in parallel with:** 087, 093, 094 (different files)

## Goal
Embed migration 011 in both live test scripts (same live/embedded guard as 003..010) and test every rule it adds.

## Context (read only these)
- supabase/tests/rls_check.sql, supabase/tests/views_check.sql (guard and `*.applied` marker pattern)
- supabase/migrations/011_manual_transactions.sql, 007_fx_sync_rpcs.sql (current RPC behaviour)

## Acceptance criteria
- [ ] Both scripts embed 011 verbatim with the guard; header/marker text says 003..011.
- [ ] Owner insert succeeds for each approved kind with a valid account (and cash expense with cash), EGP and foreign (hand rate, and pending), including a foreign cash expense; with and without an existing `merchant_id`; a tag added to the new row via `transaction_tags` succeeds.
- [ ] Rejected: `source = 'sms'`, `declined`, future date, amount <= 0, blank description, explicit `id`, `merchant_id` not in `merchants`, cash with an account, cash_expense with an account, non-cash kind without an account, bank not matching the account, `fx_source = 'api'`, rate on an EGP row, rate without source, spending kind without/with a non-spending category, flow kind with a category that does not exist. Accepted: flow kind with null category and with an existing category.
- [ ] Owner edit of a manual row: changing kind/account/currency/rate/merchant within the rules works; breaking any rule above fails; future date fails.
- [ ] SMS rows: owner can still change only category, note and rate; kind, amount, account, date, currency, merchant_id changes fail; owner cannot delete an SMS row.
- [ ] Non-owner authenticated and anon: cannot insert, update, delete or select transactions; non-owner cannot add a `transaction_tags` row to a manual row.
- [ ] `v_review`: a manual charge with an uncategorised merchant does not change that merchant's tx_count, total_egp or example_sms; SMS rows still counted as before.
- [ ] Views: a manual charge, refund, atm, salary, xfer_in/out, card_payment and a foreign pending row land in the right v_monthly_totals columns; v_spending excludes flow kinds; `ingest()` still inserts SMS rows and skips its duplicates.
- [ ] FX RPCs (with the valid test token): `pending_fx_dates` returns the date of a pending manual USD row and of a pending SMS non-USD row, but NOT of a pending manual non-USD row (e.g. EUR). `set_fx_rates` fills the pending manual USD row and the SMS row, leaves the manual EUR row pending, and leaves a hand-rated manual row unchanged. Both still reject a missing/wrong token (fail closed), and authenticated cannot execute them.
- [ ] Run inside a rolled-back transaction via Supabase MCP `execute_sql`; pass; 011 NOT applied for real. Only made-up data.

## Out of scope
- Editing the migration (findings go back to 083). Applying (086).

## Result
<!-- Filled by the agent when done. -->
