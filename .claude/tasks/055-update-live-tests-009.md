# 055 — Update rls_check.sql and views_check.sql for migration 009

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security tests: never below sonnet)
- **Status:** done (written, NOT run: no DB access in this session; manager must run both via execute_sql)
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
Files: supabase/tests/rls_check.sql, supabase/tests/views_check.sql.
- Both embed 009 verbatim (diffed against the migration) after 008, guard = categories.color_hex exists ('009:live' / '009:embedded'); headers/markers say 003..009. 009 runs after 005 in file order.
- rls_check.sql: new block D3b (~70 checks via pg_temp.chk): hex valid/preset-only/null on categories and tags (insert+update); bad hex (red, #12345, #GGGGGG, 7 chars no #, 7 digits with #, trailing newline, empty) on all 4 write paths; null hex on test rows; non-owner and anon denied on color_hex and icon writes; anon has no column privilege; authenticated has insert+update on color_hex (4 of 4); icons: new names (shopping-cart, badge-dollar-sign, a1, 48 chars) and all 16 old names insert+update OK; bad icons (Cart, space, underscore, empty, 49 chars, trailing newline, a;b, <x>, null) rejected; default 'card'; only categories_icon_format remains on icon, no old names.
- Only made-up ZZTEST data. Whole script runs in begin..rollback and always raises its report.
- NOT RUN: no psql/Supabase MCP available here; only dollar-quote balance and verbatim-embed diff checked. First real run may need small fixes.
- Run: send the whole file as one query via execute_sql (rls_check, then views_check). Expect an error whose text is "RLS_CHECK REPORT: N of N PASS, 0 FAIL" (the report is raised on purpose; nothing is saved). The "migrations:" line should show 009:embedded before apply, 009:live after.
