# 076 — Apply migration 010 live

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change touching grants: never below sonnet)
- **Status:** todo
- **Depends on:** 057 (009 applied first), 074 (no open critical findings) AND explicit user go-ahead
- **Can run in parallel with:** 075, 077

## Goal
Apply `010_merchant_names_logos.sql` to project samakrgrdarewmzlondm and run the live checks. **Do not start without the user's explicit go-ahead in this session.**

## Context (read only these)
- supabase/migrations/010_merchant_names_logos.sql, supabase/tests/rls_check.sql, supabase/tests/views_check.sql
- Supabase MCP `apply_migration`, `execute_sql`, `get_advisors`

## Acceptance criteria
- [ ] User go-ahead quoted in Result.
- [ ] `list_migrations` shows 009 applied before this; applied once with `apply_migration`, same file text, name `010_merchant_names_logos`.
- [ ] Both test scripts pass against live (marker shows 010 live).
- [ ] Security advisors run; no new warnings.
- [ ] Existing merchants unchanged (`display_name` same, new columns null); `merchant_logo_todo` with a wrong token raises `bad token`.

## Out of scope
- Editing the migration. Running the sync.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
