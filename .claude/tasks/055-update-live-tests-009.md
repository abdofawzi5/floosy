# 055 — Update rls_check.sql and views_check.sql for migration 009

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security tests: never below sonnet)
- **Status:** todo
- **Depends on:** 053
- **Can run in parallel with:** 054, 060, 061 (different files)

## Goal
Embed migration 009 in the live test scripts and add checks. Scripts run against live; 009 is embedded when not yet live, like 005..008.

## Context (read only these)
- supabase/tests/rls_check.sql, supabase/tests/views_check.sql (pattern: 'already applied, testing live state' / embedded verbatim copy, views_check.applied marker)
- supabase/migrations/009_custom_colors_icons.sql

## Acceptance criteria
- [ ] Both scripts embed 009 verbatim (comments included) with the live/embedded guard, and the header/marker text says 003..009.
- [ ] Owner can insert/update a category and a tag with a valid color_hex (and a preset color); both succeed.
- [ ] A bad hex (`red`, `#12345`, `#GGGGGG`, 7 chars without #) is rejected by the check.
- [ ] null color_hex works; existing rows are null after the migration.
- [ ] Non-owner authenticated and anon cannot write color_hex (RLS/grants); anon has no privilege.
- [ ] Icon: owner can insert and update a category with a new valid name (`shopping-cart`, `badge-dollar-sign`, `a1`) and with each of the 16 old names; all succeed.
- [ ] Icon rejected: uppercase (`Cart`), space, underscore, empty, 49 characters, `cart\n` (trailing newline), `a;b`, `<x>`, null; the old 16-name check no longer exists (live constraint list shows only the new one).
- [ ] Non-owner and anon cannot write `icon` (same RLS/grants as before).
- [ ] Scripts run inside a rolled-back transaction and pass (run via Supabase MCP execute_sql: ok to run read-safe, rolled-back tests; do NOT apply migration 009 for real).
- [ ] No real data in test fixtures.

## Out of scope
- Applying 009. Editing the migration (send findings back to 053).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
