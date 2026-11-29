# 106 — Update rls_check.sql and views_check.sql for migration 012

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security tests: never below sonnet)
- **Status:** done (run live 2026-11-29, all PASS)
- **Depends on:** 105, 084 (084 edits the same two files)
- **Can run in parallel with:** 097–104, 109, 150

## Goal
Extend the live test scripts for 012.

## Context (read only these)
- supabase/tests/rls_check.sql, supabase/tests/views_check.sql
- supabase/migrations/012_feature_flags.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] Tests: owner can set a known flag true/false; unknown key, non-boolean value, and non-object are rejected; anon and a non-owner authenticated user cannot read or update `features`.
- [x] Scripts stay rolled back (no data left behind).
- [x] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Running them live (108 does).

## Result
Manager method used: new compact `supabase/tests/live/012_check.sql` (398 lines); `rls_check.sql`/`views_check.sql` and 011_check untouched.
- begin ... deliberate `RLS_CHECK REPORT` error ... rollback, so nothing is saved. Embeds 011 (guard: authenticated has UPDATE on transactions.merchant_id) and 012 (guard: settings.features exists) verbatim, in order. Needs 003..010 live.
- 28 checks, ZZTEST-free (only fake uuids): owner reads default `{}`; sets and reads back 4 valid values (two flags true/false, one off, all 11 flags, empty); 12 bad values (unknown key, string/null/number/object values, mixed, array, string, true, json null, number) fail with SQLSTATE 23514; SQL null fails 23502; anon read/update/execute valid_features = 42501; non-owner read 0 rows, update 0 rows, data unchanged.
- Static checks only: embeds byte-identical to the migrations (python compare), quote and dollar-tag balance even outside embeds. SQL NOT executed. Needs a live run.

### Follow-up (live run)
- First run 27/28: check 28 compared against `'{}'`, but the owner loop left the all-11-flags object. Fixed in the test only: capture the owner's `features` just before the non-owner update and compare against it (check not weakened).
- 011 guard switched to `has_column_privilege(... 'merchant_id', 'INSERT')` (011 grants insert, not update, on merchant_id); marker now `011:live`. 012 stays embedded.
- Live run (execute_sql, project samakrgrdarewmzlondm, 011 embed body omitted in the sent copy since skipped): `RLS_CHECK REPORT: 28 of 28 PASS, 0 FAIL (transaction aborted, nothing saved)` / `migrations: 011:live 012:embedded`. Rolled back.
