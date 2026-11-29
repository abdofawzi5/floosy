# 084 — Update rls_check.sql and views_check.sql for migration 011

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security tests: never below sonnet)
- **Status:** done (compact file written and statically verified, NOT executed; manager runs it)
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
Method change (manager): compact `supabase/tests/live/011_check.sql` (675 lines, 50 KB; 011 embed is 288 lines of it) instead of editing `rls_check.sql` / `views_check.sql` (not touched). Same harness as `009_010_check.sql`: begin, deliberate `RLS_CHECK REPORT` error, rollback; live guard (`has_column_privilege(authenticated, transactions.account_id, INSERT)`) + verbatim embed; exact SQLSTATEs; ZZTEST data only. Needs 003..010 live.
Covers: existing-row check from 083 (zero); owner insert of all 8 kinds x EGP / USD pending / USD hand rate (cash expense has no account), bank forced from account, merchant, categories, today, foreign cash expense, tag in same statement; ~28 rejected inserts (sms, declined, future P0001, amount, description, merchant 23503, account 23502, cash/account shape, api source 42501, rate shape, category rules, currency, explicit id 42501); ~45 owner edits (valid and rule-breaking); SMS rows (only category/note/rate; kind/amount/account/date/currency/merchant/description P0001; no delete); non-owner and anon on insert/update/delete/select/tag; v_review SMS-only; v_monthly_totals (card, foreign, cash, refunds, flows, pending), v_spending, v_transactions; ingest (4 rows, 81-char id -> display_name null, 80-char keeps it, control char and leading space null, rerun skips duplicates, bad token, grants); FX RPCs (manual USD pending listed, SMS EUR listed, manual EUR not listed; set_fx_rates fills 2, leaves manual EUR pending and hand rates unchanged; bad tokens raise; authenticated denied).
Static checks: dollar-quote and single-quote balance scanned with a script (10 dollar blocks, balanced); embed byte-identical to the migration (python compare True). Not run: no SQL access. Expectations that depend on Postgres ordering (RLS check before constraints, so missing-account insert gives 23502 via the trigger-nulled bank, missing category on a spending row gives 42501 not 23503) are reasoned, not observed; a FAIL there may be a wrong expectation, not a migration bug. Window 2025-02-09..13: real rows deleted inside the transaction only.
Open: 011 embed not added to the big files (not requested). `012_check.sql` exists (other task); README still names 009_010 only.
