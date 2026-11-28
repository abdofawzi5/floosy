# 085 — Review migration 011 and its tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus (RLS, grants and trigger review)
- **Status:** todo
- **Depends on:** 084
- **Can run in parallel with:** 087, 088, 093, 094

## Goal
Read-only security and correctness review of `011_manual_transactions.sql` and the 011 parts of the live tests.

## Context (read only these)
- supabase/migrations/011_manual_transactions.sql, 004_cash_usd.sql, 007_fx_sync_rpcs.sql, 008_token_fail_closed.sql
- supabase/tests/rls_check.sql, supabase/tests/views_check.sql (011 sections)
- .claude/tasks/083-migration-manual-transactions.md (criteria)

## Acceptance criteria
- [ ] Every 083 criterion checked; findings listed as critical / major / minor with file:line.
- [ ] Explicitly checked: no path lets the owner (or anyone) edit an SMS row's amount/kind/date/account; no new grant to anon; policies are owner-only; `ingest()` untouched and its ids cannot collide; no existing live row would violate the new constraints; views count manual rows once. `pending_fx_dates` / `set_fx_rates` match 007 except the manual non-USD skip (diff them line by line: token check fail-closed, security definer, `set search_path = ''`, grants/revokes identical). Merchant on manual rows: FK only, cannot alter SMS rows' merchant, v_review counts SMS rows only, subscription detection unaffected.
- [ ] Tests cover each rejection in 084; missing cases listed.
- [ ] Verdict: pass, or back to 083/084 with findings.

## Out of scope
- Editing any file.

## Result
<!-- Filled by the agent when done. -->
