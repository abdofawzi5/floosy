# 074 — Security review: migration 010 and its tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus (RLS, grants, security-definer RPCs, sync token)
- **Status:** todo
- **Depends on:** 072, 073
- **Can run in parallel with:** 075, 077

## Goal
Read-only review of `010_merchant_names_logos.sql` and the 073 test changes before anything is applied.

## Context (read only these)
- supabase/migrations/010_merchant_names_logos.sql, 007_fx_sync_rpcs.sql, 008_token_fail_closed.sql, 003_owner_rls.sql
- supabase/tests/rls_check.sql, supabase/tests/views_check.sql (010 parts)
- .claude/tasks/072-migration-merchant-names-logos.md (criteria)

## Acceptance criteria
- [ ] Token check is fail-closed and identical in form to 007/008 in both RPCs; `set search_path = ''` and every object schema-qualified; no dynamic SQL.
- [ ] Grants: authenticated gets update on `display_name, app_domain` only (plus the old `category_id`); nothing on `logo_data`; anon has no table privilege; RPC execute only for anon.
- [ ] `logo_data` check cannot admit SVG, HTML or any non-image MIME, and its regex is anchored (no newline or suffix bypass); length cap holds. `app_domain` regex cannot carry a scheme, path, `@`, port, whitespace or newline into the sync's URL.
- [ ] `set_merchant_logos` cannot write any column other than `logo_data`/`logo_checked_at`, cannot touch merchants whose domain changed, and is bounded (100 entries). `merchant_logo_todo` leaks nothing beyond id and domain.
- [ ] Trigger interaction with `merchants_categorise` is safe (no category_source change from a name/domain edit).
- [ ] Tests cover every criterion of 072. Findings listed as critical / major / minor with file:line; critical ones go back to 072 or 073.

## Out of scope
- Writing fixes. Sync and web code (080).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
