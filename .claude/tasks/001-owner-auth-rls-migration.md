# 001 — Owner-only auth + RLS migration

- **Role:** executor
- **Complexity:** complex   → model: opus (security-sensitive: RLS, grants, sync path)
- **Status:** applied live 2026-11-28; owner manual steps pending
- **Depends on:** none
- **Can run in parallel with:** 004 (design; different files)

## Goal
Add `supabase/migrations/003_owner_rls.sql` so one signed-in Supabase Auth user (the owner) can read all bank data and make the few writes the dashboard needs. `anon` still reads nothing. The Mac sync (`ingest()`, `merchant_categories()`) keeps working unchanged.

## Context (read only these)
- `supabase/migrations/001_schema.sql`, `supabase/migrations/002_tighten_function_access.sql`
- `docs/ARCHITECTURE.md` → Security, Data model

## Design (decided by planner)
- Owner id lives in `private.config` as key `owner_uid` (inserted by the user by hand, NOT in the repo). Add `public.is_owner() returns boolean language sql stable security definer set search_path = ''` that compares `auth.uid()` to that value. `revoke all ... from public, anon`; `grant execute ... to authenticated`.
- Policies use `(select public.is_owner())` (initplan form, evaluated once per query).
- Grants (defense in depth, on top of RLS):
  - `revoke all on all tables in schema public from anon, authenticated;` (tables AND views)
  - `grant select` to `authenticated` on all 7 tables and the 5 `v_*` views.
  - `grant update (category_id) on merchants to authenticated;`
  - `grant update (category_override, note) on transactions to authenticated;`
  - `grant insert (priority, pattern, category_id, note) on rules to authenticated;`
- Policies (`to authenticated` only): `select` on all 7 tables; `update` (using + with check) on `merchants`, `transactions`; `insert` (with check) on `rules`. No delete policies. No `anon` policies.
- **Bug fix needed:** inserting a rule fires `rules_changed()` → `reapply_rules()` → `rule_category()`, but 002 revoked execute on both from `authenticated`, so a dashboard rule insert would fail. Make `rules_changed()` `security definer set search_path = public` (trigger functions cannot be called over the API). Do not re-grant `reapply_rules`/`rule_category`.
- Do not `force row level security` (ingest runs as table owner and must bypass RLS).

## Manual steps (document at top of the migration as a comment; the user does them, not the agent)
1. Supabase dashboard → Auth → disable new sign-ups; create the owner user (email only; login is by magic link).
2. `insert into private.config (key, value) values ('owner_uid', '<uuid>');` run in the SQL editor, never committed.

## Acceptance criteria
- [ ] New file `supabase/migrations/003_owner_rls.sql`; 001 and 002 unchanged (`git diff` empty on them).
- [ ] As `anon` (`set local role anon`): `select count(*)` on every table and every `v_*` view returns 0 rows or permission denied.
- [ ] As `authenticated` with a JWT `sub` that is NOT the owner uid: every table/view returns 0 rows; update on merchants/transactions affects 0 rows; insert into rules fails.
- [ ] As `authenticated` with the owner uid: can select all tables/views; can `update merchants set category_id=...` (result: `category_source='manual'`); can update `transactions.category_override` and `note`; cannot update any other column (e.g. `amount`) — permission denied.
- [ ] As owner: `insert into rules` succeeds and re-categorises matching non-manual merchants; manual merchants are untouched.
- [ ] As owner: `ingest(...)` and `merchant_categories(...)` are not executable (permission denied).
- [ ] `anon` can still call `ingest` with the right token (run `python3 -I mac-sync/sync.py` after applying; it reports counts without error).
- [ ] `is_owner()` not executable by `anon`.
- [ ] No real uuid, email, SMS or amount in the file.
- [ ] Supabase security advisor (`get_advisors` security) shows no new errors.
- [ ] Applied with Supabase MCP `apply_migration` only after the user confirms (it changes the live DB).

## Out of scope
- Any web code. Delete policies. Multi-user. Changing `ingest()`.

## Result
- Files: added `supabase/migrations/003_owner_rls.sql`. 001 and 002 not touched.
- `is_owner()`: security definer, `search_path = ''`, compares `auth.uid()::text` with `private.config.owner_uid`; null or missing row gives false. Execute revoked from public and anon, granted to authenticated.
- Grants: revoked all on every public table and view from anon and authenticated. Granted select on the 7 tables and 5 `v_*` views to authenticated. Column grants: `merchants(category_id)` update, `transactions(category_override, note)` update, `rules(priority, pattern, category_id, note)` insert.
- Policies: `to authenticated` with `(select public.is_owner())`. Select on all 7 tables, update (using and with check) on merchants and transactions, insert (with check) on rules. No delete policies and no anon policies. RLS not forced.
- Bug fix: `rules_changed()` is now security definer (its search_path is already `public` from 001). Execute revoked from public, anon and authenticated; Postgres does not check EXECUTE when a trigger fires.
- How checked: read through against 001/002 only. There is no local Postgres (no psql, Docker not running), so the SQL has not been run anywhere. The anon, non-owner and owner role tests, the sync run and `get_advisors` are still to do, after the user approves `apply_migration`.
- Not applied to the live DB (needs user approval).
- Noted, not fixed: Supabase default privileges still grant anon/authenticated access on tables and functions created later in `public`, so each new table or view needs its own revoke/grant. RLS still blocks rows with no policy.

**Applied 2026-11-28** (apply_migration 003_owner_rls). Live rls_check: 93/93 PASS (rolled back). Security advisor: 3 WARN, all intended: ingest + merchant_categories executable by anon (token-gated, Mac sync); is_owner() executable by authenticated (returns a boolean only).
