# 056 — Review migration 009 and its tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus (RLS and grants review: never below sonnet)
- **Status:** done — approved, no open critical (review only; tests not run here)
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
Approved. No critical or major findings. Reviewed 009, rls_check.sql D3b, both embeds, and 003/005 grants and policies.
Checked:
- Grants: 009 repeats the 005 insert/update column sets exactly, plus color_hex, to authenticated only. Column grants are additive, so nothing widens. 003 table-level `select on categories` and 005 `select on tags` cover the new column. Nothing for anon. Policies untouched. 005 owner_insert/owner_update never list columns, so a custom save (preset color + color_hex) passes. Keeping `color` required is sound.
- Hex check `^#[0-9A-Fa-f]{6}$`: ARE `$` is end-of-string (newline-sensitive mode off), so a trailing newline fails. Bracket ranges use code points, so no fullwidth or Arabic-Indic digits get through. Length is exact. Null is allowed on purpose.
- Icon check `^[a-z0-9-]{1,48}$`: same anchoring. Case, unicode, length and newline cases are all rejected. The old check is found through pg_constraint (contype 'c', conkey = exactly icon) and dropped with %I. The block raises unless exactly one match, and PG18 not-null rows (contype 'n') are excluded. No view, function or ingest() lists icon names.
- Web: categoryIcon() gives only allowlisted createElementNS nodes, and a name never becomes markup.
- Embeds: cmp of the 53 embedded lines against the migration file is identical in both rls_check.sql and views_check.sql. The nested `do $$` inside `$sql09$` quoting is fine.
Minor (no resend needed):
1. supabase/tests/rls_check.sql ~L1265-1300: the bad-hex and bad-icon checks expect 'error', which accepts any SQLSTATE. A permission error would also pass. The positive checks prove the grants exist, so the risk is low. Fix if wanted: add expect 'check' = sqlstate 23514 (null icon = 23502) to pg_temp.chk.
2. web/icon-lib.js L16 and web/icons.js L32 (out of scope, 060): the stored name 'constructor' passes the DB regex. Then `ALIASES[key]` returns Object, and categoryIcon falls back to the tag icon. This is harmless, but by accident. Fix if wanted: use Object.hasOwn(ALIASES, key) and Object.hasOwn(lib, name).
Not checked: live run (manager runs both scripts via execute_sql before 057).
