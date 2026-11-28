# 046 — Security review: migration 008 (token fails closed)

- **Role:** reviewer
- **Complexity:** complex   → model: opus
- **Status:** done: approved to apply (0 critical, 0 major, 4 minor)
- **Depends on:** 045, 018 (its missing-token checks)
- **Can run in parallel with:** 019, 020

## Goal
Read-only review of `008_token_fail_closed.sql` before it is applied.

## Context (read only these)
- `supabase/migrations/001_schema.sql`, `002_tighten_function_access.sql`, `008_token_fail_closed.sql`
- `supabase/tests/rls_check.sql` (missing-token checks) and the Result of 018

## Acceptance criteria
- [ ] Findings in Result as critical / major / minor with file:line.
- [ ] Checked: same signatures, definer rights, `search_path` and anon-only grants as before; only the token check changed; missing row, null token and empty token all raise; the correct token still works.
- [ ] Verdict: approve to apply, or back to 045.

## Out of scope
- Editing files.

## Result

**Verdict: approved. 008 may be applied.** No critical or major findings. Reviewer, read-only, no DB calls.

**Checked**
- Diff vs 001 lines 198-261: only the two token `if` lines changed, plus `revoke ... from public, authenticated` (equals the 001+002 end state; idempotent) and one dropped comment line. Bodies, signatures, `language plpgsql security definer set search_path = public` identical.
- `create or replace` keeps owner and ACL; definer and search_path are restated in the statement. Supabase default privileges do not fire on replace. Grants restated anyway: anon only.
- Null/empty/missing: missing key, `p` null, `p` not an object, token JSON null, `""`, missing config row (subquery null) all raise 'bad token'. Config value `''` also fails closed now. Same error text for all cases, so no oracle. Check runs before any write.
- No other overload of `ingest`/`merchant_categories` in 003-007, so no bypass path.
- `mac-sync/sync.py:181,211,215,218` sends `{'token': ...}` and `{'p': {'token': ...}}`: unchanged shape, still works.
- Test: `supabase/tests/rls_check.sql:680-751` embeds 008 verbatim (only indentation differs); 018 Result: 247/247 PASS on live, rolled back; section J (L1247-1263) covers the missing row; "anon ingest chunk adds 1 tx" covers the correct token under 008.

**Minor**
1. `008_token_fail_closed.sql:8,55`: `search_path = public` with unqualified tables; pg_temp is searched first for relations in a definer function. Pre-existing from 001; anon cannot run DDL through PostgREST, so not exploitable now. Fix later in a new migration: `set search_path = ''` and qualify names, as 007 does. Out of 008's scope.
2. `008_token_fail_closed.sql:11,57`: `is distinct from` is not constant-time. Over HTTPS + PostgREST the timing signal is not practical. Keep the token long and random (32+ bytes).
3. `supabase/tests/rls_check.sql` section H/J: no explicit `{"token":""}` check for `ingest` or `merchant_categories('')` (the fx RPCs have one at L1209/1213). The logic is covered by the coalesce branch, but add the 2 checks with the next test change.
4. `008_token_fail_closed.sql:3`: the header says "a call without a token passed"; that was only true when the config row was missing. Wording only, no action.
- Main, 2026-11-28: the live ingest_token is 43 URL-safe chars (about 32 random bytes in base64url), which meets the length advice. The value was not read.
