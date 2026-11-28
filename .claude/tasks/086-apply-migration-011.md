# 086 — Apply migration 011 live

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change touching grants: never below sonnet)
- **Status:** todo
- **Depends on:** 076 (010 applied first), 085 (no open critical findings) AND explicit user go-ahead
- **Can run in parallel with:** 087, 088, 093, 094

## Goal
Apply `011_manual_transactions.sql` to project samakrgrdarewmzlondm and run the live checks. **Do not start without the user's explicit go-ahead in this session.**

## Context (read only these)
- supabase/migrations/011_manual_transactions.sql, supabase/tests/rls_check.sql, supabase/tests/views_check.sql
- Supabase MCP `list_migrations`, `apply_migration`, `execute_sql`, `get_advisors`

## Acceptance criteria
- [ ] User go-ahead quoted in Result.
- [ ] Before applying: the 083 "no existing row violates" query returns 0 rows live.
- [ ] `list_migrations` shows 009 and 010 applied first; 011 applied once, same file text, name `011_manual_transactions`.
- [ ] Both test scripts pass live (marker shows 011 live).
- [ ] Security advisors: no new warnings.
- [ ] `pg_get_functiondef` of `pending_fx_dates` and `set_fx_rates` live shows `SECURITY DEFINER` and `search_path=''`; execute grants: anon only.
- [ ] Existing cash expenses still show in v_monthly_totals with the same totals as before (compare before/after, numbers not written to the repo).

## Out of scope
- Editing the migration.

## Result
<!-- Filled by the agent when done. -->
