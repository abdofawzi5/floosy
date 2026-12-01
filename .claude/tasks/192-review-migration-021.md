# 192 — Review: migration 021 subscription links

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (security review (never below sonnet))
- **Status:** done (Approved, minor notes only)
- **Depends on:** 191
- **Can run in parallel with:** 194

## Goal
Read-only security and correctness review of migration 021 and its tests.

## Context (read only these)
- supabase/migrations/021_subscription_links.sql, supabase/tests/live/021_check.sql, supabase/tests/rls_check.sql, .claude/tasks/191-*.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] Findings by severity with file:line in Result.
- [x] Explicitly checks: no anon access, no grant wider than needed, no change to ingest()/token RPCs, checks match 010 style, migration re-runnable safety.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
**Approved.** No critical or major findings. Reviewed (read-only): `supabase/migrations/021_subscription_links.sql`, `supabase/tests/live/021_check.sql`, `supabase/tests/rls_check.sql` diff, `docs/ARCHITECTURE.md` diff. Live DB not queried (Supabase MCP not available in this session); checked against 001/003/005/006/010 in the repo.

Explicit checks:
- No anon access: `revoke all ... from anon, authenticated` (021:48) on top of 003 default privileges; all 4 policies `to authenticated` with `(select public.is_owner())`. Tests assert anon select/insert/update/delete 42501 and zero table/column grants. OK.
- No grant wider than needed: table-level select+delete; insert/update are column grants on the 9 editable columns only (021:50-53); id and updated_at ungranted. OK.
- ingest()/token RPCs unchanged: only new files under supabase/migrations; no applied migration edited (git status). OK.
- Checks match 010: app_domain check byte-equal to 010:37-40; name/plan rule matches 010 display_name (trim, 1..80, no cntrl). OK.
- Re-runnable safety: plain `create table`/`create policy` like 010 and 019, so a second apply fails loudly inside apply_migration's transaction (no partial state). Test embeds are guarded by `to_regclass` and byte-identical (check_embed.py IDENTICAL). OK.

Executor's open questions:
- Nullable cycle (null = use detected cycle): fine.
- amount + currency required: fine; they are the match key and an App Store-only link still needs a price to show.
- merchant FK default restrict: fine; nothing deletes merchants (no `delete from merchants` in migrations, mac-sync, mcp-server, web). A future delete would fail loudly, which is the safe direction.
- Owner insert into identity column without sequence grant: fine. Identity defaults use NextValueExpr, which skips the sequence permission check; 005 tags (identity, owner inserts) already proves it live.

Minor (optional, no send-back):
1. supabase/tests/rls_check.sql K section (diff ~1920-1933): duplicate/amount/currency/name/cycle/domain checks use `'error'` (any SQLSTATE), so a 42501 would also pass. 021_check.sql pins exact codes, so coverage is real; could use exact states if `chk` ever gains them. Leave.
2. supabase/tests/live/021_check.sql:140 ("owner renames the link"): calls `pg_temp.run('authenticated', '<owner uuid>', ...)` directly instead of `pg_temp.o(...)`. Cosmetic.
3. supabase/tests/live/021_check.sql:199 "only made-up rows were touched" assertion is weak (filters on `updated_at >= now()`; inside one transaction it only catches rows written in it). Harmless; could be dropped.
4. `note` has no control-char check (newlines allowed by design). The web/MCP must render it escaped (textContent), as for other notes. Not a migration issue.

Next: 193 apply (run 021_check.sql and rls_check.sql via execute_sql before and after).
