# 154 — Update live tests for migration 018

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security tests: never below sonnet)
- **Status:** done (live run 2026-11-29: 63 of 63 PASS, rolled back)
- **Depends on:** 153, 162 (same files)
- **Can run in parallel with:** 152

## Goal
Extend rls_check.sql / views_check.sql for 018.

## Context (read only these)
- supabase/tests/*.sql
- supabase/migrations/018_*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Fee rows counted per decision on made-up data; owner cannot insert a fee manual row unless allowed; rolled back.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Running live.

## Result
- New file `supabase/tests/live/018_check.sql` (016_017_check.sql untouched). 018 embedded verbatim, skipped when `fee_egp` exists; `python3 -I supabase/tests/live/check_embed.py 018_check.sql 018_fee_kind.sql` -> IDENTICAL. Guard needs 001-015 only (016/017 not embedded: 018 touches none of their objects).
- Covers (about 70 checks, made-up ZZTEST data, months 2001-03/04, ends with the RLS_CHECK REPORT error so all rolls back): column type/check/grants (no INSERT/UPDATE on fee_egp), v_monthly_totals 19 columns with fees_egp, fee_count last, v_transactions unchanged; ingest() token still fails closed, stores fee (45.50, 0, null key, JSON null, "", "7.25"), source 'sms', idempotent, negative fee 23514, "abc" 22P02, overflow 22003; fees_egp 52.75 / fee_count 3 and spent_egp 1680 (fee not added), no-fee month null/0, Cairo month boundary, non-owner/anon see nothing; owner/non-owner/anon cannot write fee_egp (42501); manual row with fee refused by check 23514; negative fee 23514.
- (superseded by the live run below) NOT run: the tester session has no Supabase MCP tool, so the live run on samakrgrdarewmzlondm is still to do (send the file text as ONE execute_sql; expect a P0001 `RLS_CHECK REPORT: N of N PASS`). Expected-value guesses to watch if a FAIL shows: spent_egp 1680 for uncategorised EGP charges, 22003 for the overflow case. Statement-source fee row not tested (016 not live).

## Live run (2026-11-29, project samakrgrdarewmzlondm, 3 runs max, used 3)
- REPORT line: `RLS_CHECK REPORT: 63 of 63 PASS, 0 FAIL (transaction aborted, nothing saved)` (migrations: 018:embedded).
- Run 1: 38/63, run 2: 61/63, run 3: 63/63. All failures were test bugs, not migration bugs: `transactions.sms_id` (generated = id for sms rows, 004) has an FK to raw_sms, so (1) `pg_temp.ing()` payload now also sends a matching `sms` entry, (2) a `raw_sms` row `zztest-h2` is inserted in setup for the direct sms insert check. Only `018_check.sql` edited; embed still IDENTICAL.
- After: `schema_migrations like '018%'` = 0, no `fee_egp` column, no zztest rows. 018 is still NOT live. No migration bug found.

## Rerun after 153 follow-up fix (2026-11-29, 1 run, no test edits)
- REPORT line: `RLS_CHECK REPORT: 81 of 81 PASS, 0 FAIL (transaction aborted, nothing saved)` (migrations: 018:embedded). Includes the re-ingest backfill checks (b1..b4, manual-row id clash, wrong token). Embed IDENTICAL. 018 not live afterwards (no fee_egp column), no zztest rows, accounts, categories or tokens left.
