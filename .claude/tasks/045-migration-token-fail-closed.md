# 045 — Migration 008: sync token check fails closed in ingest() and merchant_categories()

- **Role:** executor
- **Complexity:** complex   → model: opus (changes `ingest()` and the sync token check)
- **Status:** done (written, not applied)
- **Depends on:** none (writing). Applied after 043's 007, in 021.
- **Can run in parallel with:** 015, 016, 017, 043, 044, 023, 024, 047 (different files)

## Goal
Fix task 003's major finding: if the `ingest_token` row is ever missing, `NULL is distinct from NULL` is false, so a call without a token passes. Write `supabase/migrations/008_token_fail_closed.sql` that redefines both functions with a check that fails closed and nothing else changed.

## Context (read only these)
- `supabase/migrations/001_schema.sql` → `ingest()`, `merchant_categories()`; `002_tighten_function_access.sql`
- Task 003 → Result (the finding)

## Design (decided by planner)
- `create or replace` both functions with the **same** signature, body, `security definer`, and `search_path`. Change only the token check to: raise `'bad token'` when the given token is null or empty, when the config value is null or missing, or when they differ.
- Re-state grants after the replace: `revoke all … from public, authenticated`, `grant execute … to anon`.

## Acceptance criteria
- [ ] New file `supabase/migrations/008_token_fail_closed.sql`; 001–007 unchanged.
- [ ] A diff of each function body against 001 shows only the token-check lines changed (paste the diff summary in Result, no secrets).
- [ ] `python3 -I mac-sync/sync.py --dry-run` still runs; the request shape `sync.py` sends is unchanged.
- [ ] Not applied (021 applies it after 046 approves). Tests are in 018.

## Out of scope
- Constant-time compare, rate limiting (noted in 003, not needed for one user).

## Result
Files: `supabase/migrations/008_token_fail_closed.sql` (new). 001-007 untouched; `mac-sync/` untouched.

Bodies were copied from 001 with `sed` (lines 198-247, 252-259) and only the token line replaced.
Diff of each body against 001:
- `ingest`: 1 line -> 2 lines. `if p->>'token' is distinct from (...)` became `if coalesce(p->>'token', '') = '' or p->>'token' is distinct from (...)`.
- `merchant_categories`: 1 line -> 2 lines. Same change on `token`.
Fail-closed cases: null/empty token raises (clause 1); missing row means a non-empty token is distinct from NULL, so it raises; a mismatch raises. Grants restated: `revoke all ... from public, authenticated`, `grant execute ... to anon`.

Checks:
- `python3 -I mac-sync/sync.py --dry-run` runs (prints counts). `sync.py` not changed, so the request shape is the same.
- No local Postgres, so the SQL was not parsed or run. Not applied (021 applies it; tests in 018).

Notes (not fixed):
- Task 041 also plans to fix this token check inside `007_ingest_fx.sql`, but 043 now owns 007 and says it does not redefine `ingest`. If 041 still runs, it must start from 008's check, or migration order will undo it.
- The live `ingest_token` row must exist and be non-empty before 008 is applied. If it is missing, the Mac sync gets 'bad token' (this is the intended fail-closed behaviour).
