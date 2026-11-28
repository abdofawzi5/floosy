# 019 — View arithmetic checks: spending, cash, USD, tags, month rates

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done: 50 of 50 PASS on live (rolled back), 2026-11-28
- **Depends on:** 015, 016, 017, 043
- **Can run in parallel with:** 018 (different file), 023, 024

## Goal
A new `supabase/tests/views_check.sql` that proves the views add up the way the design says, using made-up rows in one rolled-back transaction.

## Context (read only these)
- `supabase/migrations/004_cash_usd.sql`, `005_categories_tags.sql`, `006_settings_fx_rates.sql`, `007_fx_sync_rpcs.sql`
- Tasks 015–017 → Design sections
- `supabase/tests/rls_check.sql` (style only: how it embeds a not-yet-live migration and raises a report)

## Acceptance criteria
- [ ] `begin; … rollback;`, made-up data only, runs as the table owner (no role switching needed), and embeds 004–007 when they are not live, like rls_check does.
- [ ] Asserts, for one made-up month:
  - an ATM row is not in `spent_egp` and is in `cash_withdrawn_egp`
  - a manual cash expense is in `spent_egp`, `cash_spent_egp` and its category
  - a USD charge with rate 50 counts `amount*50` in `spent_egp` and `foreign_egp`; a EUR charge with a rate does too; a foreign charge with no rate is in neither, and is counted in `foreign_pending_count` and under its own currency in `foreign_pending` (USD and EUR amounts are never added together); a refund subtracts
  - `spent_egp = card_egp + foreign_egp + cash_spent_egp - refunds_egp`
  - the sum of `v_monthly_summary.spent_egp` over categories = `v_monthly_totals.spent_egp`
  - outgoing transfers and card repayments are not in `spent_egp`
- [ ] Tags: a hand tag shows in `tag_ids` and not in `inherited_tag_ids`; a category tag with `since` = D covers a row on D and not on D-1; `until` = D covers D-1 and not D; a row moved to another category loses the first category's inherited tags; a tag that is both hand-added and inherited appears once, as hand-added.
- [ ] `set_fx_rates` (007) fills a pending USD row, which then counts in `spent_egp`; a row with a `manual` rate keeps it.
- [ ] `v_month_rates`: own rate → estimated false; missing month → earlier rate, estimated true; no earlier rate → null.
- [ ] Run once (main session runs `execute_sql` if needed); record pass/fail per assert in Result.

## Out of scope
- Access rules (018). Fixing migrations.

## Result
Wrote `supabase/tests/views_check.sql`: 51 checks, one `begin;` ... `rollback;`, no commit. Migrations 003-008 embedded behind live guards (004-008 byte-equal to the files; 003 equal minus comments, as in rls_check). Made-up ZZTEST data in 2000-01..2000-05; every check filters to those months or ids. Final DO block always raises `VIEWS_CHECK REPORT: X of Y PASS ...`.
Covers: ATM out of spent / in cash_withdrawn; manual cash in spent, cash_spent, category; USD 50 and EUR 60 in spent and foreign; pending in neither, counted, per-currency foreign_pending; refund; spent identity; summary sum = totals; transfers and repayments excluded; tags (hand, since D / D-1, until D / D-1, move category, hand+inherited once); set_fx_rates fills pending and keeps manual; v_month_rates own / earlier / null (EUR rate ignored).
Not run (no DB tool): pass/fail pending the user's run in the SQL editor.
Task vs migrations: task says "004-007", embedded 003-008 (008 and 003 needed for the fail-closed token and is_owner policies). Task says v_month_rates "missing month -> earlier rate" - matches 006 (USD only). Criterion "run once, main session execute_sql" replaced by user paste.

## Run on live, 2026-11-28
- The user ran views_check.sql in the SQL editor ("Run without RLS"; the warnings are false positives from dynamic EXECUTE and the temp table): `VIEWS_CHECK REPORT: 50 of 50 PASS, 0 FAIL`. Migrations 003:live, 004-008:embedded.
- Persistence check (main, MCP, read-only): no new tables, functions, columns or test rows; token untouched.
