# 074 — Security review: migration 010 and its tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus (RLS, grants, security-definer RPCs, sync token)
- **Status:** done (reviewed 2026-11-29; no open critical, 1 major)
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

Reviewer (opus), 2026-11-29. Read-only. Checked: 010 file, 007/008 token form, 003 grants/policies, 001 ingest + merchants_categorise, rls_check.sql/views_check.sql 010 parts (embedded 010 text diffed: identical to the migration in both files), sync.py fill_logos payload.

**No open critical.**

Criteria:
- Token check: identical form to 007 (`coalesce(..,'')=''` or `is distinct from` subquery on private.config) in both RPCs; `security definer`, `set search_path = ''`, all objects schema-qualified, no dynamic SQL. PASS.
- Grants: only `update (display_name, app_domain)` added to authenticated; nothing on logo_data/logo_checked_at; no anon table grant; both RPCs revoked from public+authenticated, execute to anon; trigger fn revoked from all. Table-level select from 003 covers the new columns for the owner (wanted, web reads the logo). PASS.
- logo_data: MIME allowlist (no svg/html), `^...$` anchored, base64 class has no newline (Postgres ARE `$` = end of string unless newline-sensitive mode), 28,000 cap > max sync output (20,480 bytes -> 27,308 b64 + prefix). app_domain regex: no scheme, path, `@`, port, whitespace, newline, IP, trailing dot, uppercase. Sync re-validates with the same regex before building the URL. PASS.
- set_merchant_logos writes only logo_data/logo_checked_at, matches on id AND app_domain (stale domain skipped), 100 cap raises, bad entries skipped. merchant_logo_todo returns id+domain only, limit 100. PASS.
- Triggers: set_merchant_logos does not touch app_domain, so merchants_logo_reset never fires from it; merchants_categorise only flips category_source when category_id changes, so name/domain/logo edits leave it alone. Tests cover both. PASS.
- Tests cover every 072 criterion (grants, bad/good name and domain values, SVG/HTML/non-base64/oversize logos, 28,000 limit, 100/101 entries, stale domain, todo 30-day window and 100 cap, ingest keeps owner name). Sync payload (`{'token'}`, `{'p': {token, logos}}`) matches both RPC signatures.

Findings:
- MAJOR, supabase/migrations/008_token_fail_closed.sql:33-36 (ingest, unchanged) vs 010_merchant_names_logos.sql:32-36. ingest() inserts display_name = merchant_id. The new check makes any merchant id over 80 chars, with a control character, or with outer spaces raise a check violation. `on conflict do nothing` does not catch check violations, so the whole ingest chunk (up to 1,500 SMS) rolls back. sync.py:333 then raises before .sync_state.json is written (sync.py:338), so every later sync retries the same chunk and fails: the sync is stuck until a code fix. Not critical: no data loss (SMS stay in chat.db), no security exposure, and live data is clean today (881 merchants, 0 violations, max 46). norm() (analyze.py:41-42) already collapses whitespace and strips, so only >80 chars or a non-whitespace control char can trigger it; the refund_ar regex `(.+?)(?:\s*\.|>|$)` can in theory capture a long tail. Fix in a NEW migration 011 (create or replace ingest(), body otherwise copied from 008): store the id as display_name only when it passes the rule, else null, e.g.
  `case when char_length(m) <= 80 and m = btrim(m) and m !~ '[[:cntrl:]]' then m end`
  (the web name helper must fall back to merchant id when display_name is null; check 077 does). Do not truncate: a cut name would look owner-set. Add one rls_check test: ingest of an 81-char merchant id succeeds, stores display_name null. Does not block applying 010 (076); schedule 011 before the next real sync risk grows.
- MINOR, 010:103: `jsonb_typeof(...) is distinct from 'array' or jsonb_array_length(...) > 100` — SQL OR is not guaranteed to short-circuit, so a non-array `logos` may raise "cannot get array length of a non-array" instead of the friendly message. Still raises, so safe. No action needed.
- MINOR, 010:32-36: `[[:cntrl:]]` does not reject Unicode format chars (bidi override U+202E, zero-width). Owner-only write and the web renders as text, so no action now.

Ponytail: nothing to delete. The duplicated logo regex inside set_merchant_logos is justified (skip instead of raise).
Not checked live (reviewer does not run SQL); the 073 test run is the tester's/manager's.
