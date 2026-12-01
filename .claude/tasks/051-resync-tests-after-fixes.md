# 051 — Re-sync both live test scripts after the 049 fixes

- **Role:** tester
- **Complexity:** complex   → model: opus (RLS tests)
- **Status:** static checks pass (2026-12-01); live SQL not run (needs the Supabase SQL editor)
- **Depends on:** 049, 050
- **Can run in parallel with:** nothing in `supabase/`

## Do
1. In `supabase/tests/rls_check.sql` and `supabase/tests/views_check.sql`, replace the embedded copies of 004–007 so they match the current migration files byte for byte (statements). 008 is unchanged.
2. Update every existing check that the 049 changes break. These are deliberate behaviour changes, so update the expectation and do not weaken the check. Examples: the `foreign_egp` column of `v_monthly_summary` is now `foreign_net_egp`; flow totals now sum `amount_egp`; `rate_pending` no longer applies to declined rows.
3. Add checks for every item in 049 Result → "Behaviour changes the 051 tests must cover": RLS and policy items go in `rls_check.sql`, view and maths items in `views_check.sql`. Also add the two empty-token checks from review 046 (`ingest` with `{"token":""}` and `merchant_categories('')`) to `rls_check.sql`.
4. Keep the harness rules:
   - one `begin;`, no COMMIT, ends in `rollback;`
   - the final DO always raises the report
   - made-up ZZTEST data only; dates in 2000, except the 2024-03-01/02 boundary rows, which must also be ZZTEST and filtered by id
   - never select real rows
5. Statically check both files: dollar quotes balance, the transaction structure is intact, and the embeds equal the migration files.

## Acceptance criteria
- [x] The embedded 004–008 in both files equal `supabase/migrations/` (checked by script).
- [x] Every 049 behaviour change and the two 046 empty-token cases have a check.
- [x] No check was deleted except one replaced by a stricter or renamed version (list them in Result).
- [x] No live DB call. The user runs both files in the SQL editor.

## Result (tester, 2026-11-28)
Written, not run: no live DB call. The user pastes each file into the Supabase SQL editor; the final DO raises the report.

**Expected counts:** `supabase/tests/rls_check.sql` 284 checks (was 247: +37). `supabase/tests/views_check.sql` 79 checks (was 50: +29).

**Embeds:** 004, 005 and 007 replaced with the current migration text in both files (006 and 008 were already equal). A script compared each `execute $sqlNN$ ... $sqlNN$` body with `supabase/migrations/00N_*.sql`: all 5 x 2 equal (trailing newline only).

**Static checks (script):** dollar quotes balance at every nesting level (lexer that skips `--` comments and '...' strings and recurses into each dollar body); top level is `begin;` ... final `do` (report) ... `rollback;`, one begin, no COMMIT. ZZTEST data dates are all in 2000 (plus the existing 1999 fx_rates months) except the 2024-03-01/02 boundary rows; 2024-02-29 appears only as a filter value, with no row on it.

**Old checks changed (deliberate 049 behaviour changes, none deleted):**
- rls I `anon pending_fx_dates lists the pending USD day` (2000-01-20, positive) -> `pending_fx_dates skips pending USD day 2000-01-20 (before api_first_day)` (zero). 049 #1.
- rls I `anon pending_fx_dates lists the pending EUR day` -> `... skips pending EUR day 2000-01-20 (before api_first_day)` (zero). 049 #1.
- rls I `anon pending_fx_dates lists month-end 2000-01-31 (no month rate yet)` -> `... skips USD month target 2000-01-31 (before api_first_day)` (zero). 049 #1.
- views `summary zz_test_a foreign_egp = 500` -> `summary zz_test_a foreign_net_egp = 500` (column renamed). 049 #14.
- Unchanged but now weaker: rls I `pending_fx_dates skips a month with a manual rate` (2000-02) is now zero because of api_first_day as well. A 2024 version would need a real fx_rates row changed, so it was not added.

**New checks, rls_check.sql:** manual insert with installment category OK; cash/transfer/income(salary)/nonexistent category denied (RLS). Description 200 OK, 201 fails on insert and update. Manual row update of category to cash/transfer/income denied (restrictive `manual_spending_category`); to installment and back to expense OK; SMS row to cash type still OK. Categories insert/update: name_ar null OK, 2 spaces denied, 41 chars denied, 40 chars OK. `set_category_tag(...,false,false)` with an open since > today row and an open 2000 row: no raise, future row deleted, old row until = today, no open row left. Direct `category_tags` insert: disabled tag denied, enabled OK. Review 046: `ingest {"token":""}` raises, `merchant_categories('')` raises. pending_fx_dates: Feb 2024 USD month target (2024-02-29) not listed; a foreign row on 2024-03-01 is not listed and stays rate_pending; one on 2024-03-02 is listed; a pending foreign ATM is listed; a declined foreign row is not listed and not rate_pending. pending_fx_dates returns no ids, so the boundary rows (ids `zztest-sms-b*`) use made-up currency codes ZZB/ZZF/ZZD and the checks filter on them; the Feb 2024 check filters on USD + that day (always 0 by the function's filter).

**New checks, views_check.sql:** month 2000-06 (USD charge 10 and USD refund 2 at 50, EGP 30): summary foreign_net_egp 400, spent 430; totals foreign_egp 500 (charges only), refunds 100, identity holds; `foreign_net_egp` column exists, `foreign_egp` does not. Month 2000-07 (USD atm/xfer_out/xfer_in/salary/card_payment with no rate, EGP atm 50, EGP charge 100, USD declined 9): pending -> 5 rows rate_pending, declined not, foreign_pending_count 5, foreign_pending {USD: 105}, cash_withdrawn 50, other flow totals null, spent 100, none in v_spending. After rating the 5 at 50: none pending, count 0, foreign_pending null, flows 550/1000/1500/2000/250, spent still 100, none in v_spending.

Risk: not run. Expectations `denied` (42501) rely on Postgres checking RLS WITH CHECK before CHECK/FK constraints, which is its documented order.

## Test run (tester, 2026-12-01)
- **Python unit tests** `python3 -I -m unittest discover mac-sync/tests`: Ran 41 tests, OK. No network sync run.
- **Embeds (re-checked independently, script in scratchpad):** `execute $sqlNN$ ... $sqlNN$` bodies for 004, 005, 006, 007, 008 equal `supabase/migrations/00N_*.sql` in both `rls_check.sql` and `views_check.sql` (trailing newline ignored). Pass.
- **Dollar quotes:** balanced in both files (lexer skips `--` comments and `'...'` strings). Pass.
- **Transaction structure:** one `begin;` (line 18 rls, line 13 views), no `commit` word anywhere, ends with `rollback;`, final `do $$` report block present (rls line 1968, views line 1267). Pass.
- **Check counts:** `views_check.sql` has 79 `perform pg_temp.chk(` calls, matching the 79 claimed. `rls_check.sql` has 277 `perform pg_temp.chk(` calls, not the 284 claimed. Some checks sit in `foreach` loops (e.g. line 1640 runs 3 items), so the row total may still be 284 at run time; this is not verified statically. The real count shows only in the SQL editor output.
- **Coverage spot-check:** the 049 items (`foreign_net_egp`, pending_fx_dates api_first_day boundary, set_category_tag, manual_spending_category, name/tag checks) and the two 046 empty-token cases (`ingest` with `"token":""` at rls line 1817, `merchant_categories('')` at line 1819) are present.
- **Not run:** `supabase/tests/rls_check.sql` and `supabase/tests/views_check.sql` need the live DB (no local Postgres here; docker not used). The user runs each file in the SQL editor; the final DO raises the report. Expected result: `RLS_CHECK REPORT: N of N PASS` (always_report on) or `views` equivalent.
- **Test-file problems found:** none. No production bugs found. No edits made to test files.
