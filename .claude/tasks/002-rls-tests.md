# 002 — RLS / grants test script

- **Role:** tester
- **Complexity:** complex   → model: opus (security)
- **Status:** done (run on live DB, rolled back)
- **Depends on:** 001
- **Can run in parallel with:** 004

## Goal
A repeatable SQL check that proves the access rules of 001, runnable with Supabase MCP `execute_sql`, inside one transaction that is rolled back (leaves no data).

## Context (read only these)
- `.claude/tasks/001-owner-auth-rls-migration.md` (acceptance criteria = test list)
- `supabase/migrations/003_owner_rls.sql`

## Acceptance criteria
- [ ] File `supabase/tests/rls_check.sql`: `begin; ... rollback;`. Simulates roles with `set local role` and `set local request.jwt.claims = '{"sub":"...","role":"authenticated"}'`.
- [ ] Uses a made-up owner uuid it inserts itself into `private.config` inside the transaction (temporarily replacing the real one, restored by rollback), plus made-up merchants/transactions/rules (e.g. `TEST SHOP 1`, amount 100.00). No real data.
- [ ] Covers every acceptance bullet of task 001 that is SQL-checkable; each check raises an exception with a clear message on failure (`do $$ ... assert ... $$`), so a clean run means pass.
- [ ] Run once against the project; output recorded in Result (pass/fail per check, no real data in the log).
- [ ] `python3 -I mac-sync/sync.py --dry-run` still runs.

## Out of scope
- Fixing the migration (report failures back to executor via Result).

## Result
- File: `supabase/tests/rls_check.sql`. One query: `begin;` ... `rollback;`, no commit, no drop, no psql meta-commands.
- Migration 003: verbatim copy of its statements (header comment dropped), kept in sync by hand. Run via `execute` inside a DO block only when `public.is_owner()` does not exist yet, so the same script tests the live state after `apply_migration`.
- Test data: made-up only (`ZZTEST SHOP 1/2/3`, `zztest-sms-*`, `ZZTEST:0000`, `zz_test_a/b`, fake uuids `...a001` owner / `...b002` non-owner, fake token). `private.config` `owner_uid` and `ingest_token` are upserted inside the transaction; real values are never selected or printed.
- Harness: `pg_temp.chk(name, role, uid, sql, expect)` sets `request.jwt.claims`, `request.jwt.claim.sub` and `role` with `set_config(..., true)` (= SET LOCAL), runs the SQL in a sub-block that catches errors, resets role to the session role, records PASS/FAIL in temp table `rls_results`, and raises a notice.
- Checks (about 87): anon on all 12 tables/views, anon writes and anon execute of is_owner/reapply_rules/rule_category; non-owner reads 0 rows on all 12, updates 0 rows, rule insert denied, delete; owner is_owner true, select on all 12; owner update `merchants.category_id` gives `category_source='manual'`, other merchant columns denied; `transactions.category_override`/`note` allowed, amount/kind/merchant_id/occurred_at denied; categories update and merchants/categories insert denied; owner rule insert runs the trigger, rule re-categorises the non-manual merchant and leaves the manual one alone; owner delete denied on all 7 tables; owner execute of reapply_rules/rule_category/ingest/merchant_categories denied; anon ingest (sync.py call shape: sms+accounts+tx+seed chunk, then subscriptions call) and merchant_categories with the token work, a wrong token raises.
- Results: final DO block raises an exception carrying the full per-check report (`RLS_CHECK REPORT: X of Y PASS ...`) while `rls_check.always_report = 'on'` (default) or when any check fails. The aborted transaction saves nothing. A `select` of `rls_results` also runs before it.
- Not run yet: no database access from the tester. Pass/fail output still to be recorded here after the main session runs it with `execute_sql`.
- `python3 -I mac-sync/sync.py --dry-run` still runs.

**Run 2026-11-28 (live DB via execute_sql, one transaction, aborted by the report, nothing saved):** 85/87 PASS. The 2 FAILs were a test typo (extra `)` in check 86, fixed in the script). That check was then rerun on its own, also rolled back: subscriptions ingest works and writes its row (this rerun did not include migration 003; check 84 already showed ingest works with 003). After the run: `is_owner()` does not exist live, no ZZTEST rows remain, private.config unchanged.

**Rerun 2026-11-28 after review fixes (live DB, aborted transaction, nothing saved):** 93/93 PASS with 003 including M1 default-privilege revokes and the global function EXECUTE revoke. Afterwards: is_owner() not live, no ZZTEST rows or tables, private.config unchanged.
