# 056 — Review migration 009 and its tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus (RLS and grants review: never below sonnet)
- **Status:** todo
- **Depends on:** 053, 055
- **Can run in parallel with:** 054, 060, 061 (different files)

## Goal
Read-only review of 009_custom_colors_icons.sql, rls_check.sql, views_check.sql before the migration goes live.

## Context (read only these)
- supabase/migrations/009_custom_colors_icons.sql, supabase/tests/*.sql, 005_categories_tags.sql

## Acceptance criteria
- [ ] Grants only to authenticated, only the intended columns; nothing widened for anon or on other columns.
- [ ] Check constraint correct and not bypassable (case, length, newline, trailing characters).
- [ ] Icon check `^[a-z0-9-]{1,48}$` is not bypassable (newline, length, unicode, case); the old check was dropped by its real name; no data in `icon` can break the web (web builds nodes with createElementNS only, so a stored name is never markup).
- [ ] Decision on keeping color not null is sound; no policy hole opened.
- [ ] Embedded copies match the migration file byte for byte.
- [ ] Findings listed as critical/major/minor in Result; critical findings go back to 053 or 055.

## Out of scope
- Fixing issues yourself.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
