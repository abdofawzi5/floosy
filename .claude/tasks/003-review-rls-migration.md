# 003 — Security review: auth + RLS migration

- **Role:** reviewer
- **Complexity:** complex   → model: opus
- **Status:** done
- **Depends on:** 001, 002
- **Can run in parallel with:** 004

## Goal
Read-only security review of `003_owner_rls.sql` and the test script before any web code depends on it.

## Context (read only these)
- `supabase/migrations/001_schema.sql`, `002_tighten_function_access.sql`, `003_owner_rls.sql`
- `supabase/tests/rls_check.sql` and the Result of task 002

## Acceptance criteria
- [ ] Findings listed in Result as critical / major / minor, each with file:line.
- [ ] Explicitly checked: anon cannot read any table or view; views are `security_invoker`; `is_owner()` and `rules_changed()` have fixed `search_path`; no security-definer function callable by `authenticated` except `is_owner()`; column-level update grants are minimal; `ingest` path unaffected; sign-up disabled is documented.
- [ ] Verdict: approve, or back to 001 with the critical findings.

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done. -->

**Review 2026-11-28 (reviewer, read-only). Verdict: approve to apply. No critical findings. One major item is cheap to fold into 003 before it is applied.**

Checked and OK:
- anon reads nothing. 003:25 revokes all table/view grants from anon. Every policy is `to authenticated` and gated by `is_owner()`.
- All 5 views are `security_invoker = true` (001:129,140,145,152,174). Base-table RLS applies through them, including the `raw_sms` subquery in `v_review`.
- `is_owner()` (003:15): security definer, `search_path = ''`, names fully qualified, fails closed when `owner_uid` is missing or the caller is anon (NULL becomes false). Grants: authenticated only.
- `rules_changed()` (003:56): keeps `search_path = public` from 001:123. Owned by the migration role (postgres, owns the tables), so `reapply_rules()` and the UPDATE run as owner and bypass RLS. Trigger functions cannot be called through RPC. Execute is revoked from public, anon and authenticated.
- Rule patterns are used only as values (`~*` and `position`), never as dynamic SQL, so they cannot inject SQL. An invalid `re:` regex makes the trigger fail and rolls the INSERT back, so a bad rule cannot be stored. ReDoS: only the owner can insert. The Postgres regex engine plus the authenticated `statement_timeout` limit the cost (definer does not reset GUCs).
- The only security-definer functions authenticated can call: `is_owner()`. `ingest`/`merchant_categories` were revoked from authenticated in 002:3-4. `reapply_rules`/`rule_category` were revoked from everyone in 002:5-6.
- Column update grants are minimal: `merchants(category_id)`, `transactions(category_override, note)`, insert `rules(priority, pattern, category_id, note)`. There is no delete, and no write on categories, accounts, raw_sms or subscriptions.
- `ingest` path unaffected: definer as table owner, RLS not forced (003:12). The `merchants_categorise` trigger runs as owner inside it. `mac-sync/sync.py:100-108` only calls `/rpc/ingest` and `/rpc/merchant_categories` with the publishable key. It never touches tables directly, so nothing breaks.
- `private` schema: usage revoked from public, anon and authenticated (001:194). It is not an exposed API schema. `auth` is not exposed by PostgREST.
- Manual steps (003:5-10): the order is safe. Between apply and the `owner_uid` insert every policy denies (fail closed). A stranger who signs up before sign-ups are disabled is `authenticated` but sees 0 rows.

Findings:
- MAJOR, 003:25: Supabase default privileges still grant ALL on future tables, views, sequences and functions in `public` to anon and authenticated. Line 25 only fixes existing objects. A table added later without RLS, or a view without security_invoker, would be readable and writable by anon at once. Fix: add these lines to 003 (it is not applied yet):
  `alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;`
  `alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;`
  `alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;`
  Then every later migration must grant explicitly.
- MAJOR (note only, out of scope to change), 001:202 and 001:255: the token check fails open. If the `ingest_token` row is ever missing, `NULL is distinct from NULL` is false, so a call without a token passes. Fix later: `if coalesce(p->>'token','') = '' or p->>'token' is distinct from (...)`, or require the config value to be not null. The text compare is not constant-time. That is not practical to exploit over HTTPS with jitter, but there is no rate limit, so the token must be long and random (32+ bytes).
- MINOR, 003:25: sequences are not covered (`rules_id_seq` keeps the default anon/authenticated USAGE/SELECT). PostgREST does not expose it, and identity inserts do not need it. Fix: `revoke all on all sequences in schema public from anon, authenticated;`.
- MINOR, 001:90: `merchants_categorise()` keeps the default EXECUTE for anon and authenticated. It is a trigger function, so it cannot be called, but the Supabase linter and `pg_proc` audits will flag it. Fix: `revoke all on function merchants_categorise() from public, anon, authenticated;`.
- MINOR, 003:56 / 001:123: the definer function uses `search_path = public` and not `''`. It cannot be exploited today because no API role can run DDL. Fix (optional): `alter function rules_changed() set search_path = public, pg_temp;` so pg_temp is searched last.
- MINOR, 003:6-9 (header): also disable anonymous sign-ins (anonymous users get the `authenticated` role; harmless because of `is_owner`, but tidy). Copy the uuid exactly (lowercase) from the dashboard, because `is_owner` compares text. A wrong case fails closed. Re-running step 2 conflicts on the primary key, so use `on conflict (key) do update set value = excluded.value`.
- MINOR, 003:34: the owner can insert an empty pattern or `re:`. It matches every merchant and recategorises everything at that priority. Fix (optional, new migration): `check (pattern not in ('', 're:'))`.
- MINOR, process: the 002 Result records 85/87 plus a rerun of the fixed check *without* 003. A full 87/87 run with 003 is not recorded in the task file. Rerun once after apply (the script supports the live state).

Not checked: live `pg_default_acl`, the realtime publication and storage buckets (no DB access from this agent). Run `select * from pg_default_acl;` and `select * from pg_publication_tables;` to confirm.

Fixes M1 + minors 1,2,4 applied to 003 (not live)

Added global default revoke of function EXECUTE from PUBLIC (per-schema revoke was not enough; found by live rolled-back test).
