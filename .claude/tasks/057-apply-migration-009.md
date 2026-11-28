# 057 — Apply migration 009 to live Supabase

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change touching grants: never below sonnet)
- **Status:** todo
- **Depends on:** 056 (no open critical findings) AND explicit user go-ahead
- **Can run in parallel with:** 054, 060, 061 (different files)

## Goal
Apply 009_custom_colors_icons.sql to project samakrgrdarewmzlondm and run the live checks. **Do not start without the user's explicit go-ahead in this session.**

## Context (read only these)
- supabase/migrations/009_custom_colors.sql, supabase/tests/rls_check.sql, views_check.sql
- Supabase MCP apply_migration, execute_sql, get_advisors

## Acceptance criteria
- [ ] User go-ahead quoted in Result.
- [ ] Applied once with apply_migration, same file text, name 009_custom_colors_icons.
- [ ] rls_check.sql and views_check.sql pass against the live state (marker shows 009 live).
- [ ] Security advisors run; no new warnings.
- [ ] Existing categories/tags rows still read fine; color_hex null on all; `icon` values unchanged; a test insert with `icon = 'shopping-cart'` is accepted (roll back or delete the test row).

## Out of scope
- Editing the migration. Web changes.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
