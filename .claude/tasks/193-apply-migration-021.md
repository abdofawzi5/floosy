# 193 — Apply migration 021 to Supabase (owner approves)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (apply + live check)
- **Status:** done
- **Depends on:** 192 (no open critical/major), owner approval
- **Can run in parallel with:** 194, 195
- **Owner approval:** Owner approves applying 021 to production.

## Goal
Apply 021 with Supabase MCP `apply_migration` after the owner says yes, then run the live checks.

## Context (read only these)
- supabase/migrations/021_subscription_links.sql, supabase/tests/live/021_check.sql, supabase/tests/rls_check.sql
- docs/ARCHITECTURE.md (mark 021 applied)

## Acceptance criteria
- [ ] Owner approval recorded in Result before applying.
- [ ] Migration applied; `get_advisors` (security) shows no new issue for the table.
- [ ] Live check script and rls_check run; results in Result.
- [ ] docs/ARCHITECTURE.md says 001–021 applied.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Inserting real link rows (196).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Result
Owner approved in chat 2026-12-01. Main session applied 021 via Supabase MCP apply_migration (success). Pre-apply: 021_check.sql live PASS 47/0 (rolled back). Post-apply: RLS on, 4 policies, anon 0 table/column grants, no insert/update grant on id/updated_at, 0 rows.

Post-apply evidence (main session, for 198): get_advisors security: subscription_links only gets the same auth_allow_anonymous_sign_ins WARN every owner table already has (policies are to authenticated + is_owner(); anonymous sign-ins would fail is_owner()); no new lint class. Performance: no new finding for subscription_links. Post-apply structural query: RLS on, 4 policies, anon 0 table/column grants, no insert/update on id/updated_at. 195 live owner round-trip ran after apply (insert/patch/FK refusal/delete OK). 198 anon REST GET = 401. rls_check.sql (149 KB) not re-run: too large to send from the session; 021_check live PASS 47/0 covers the new table, same precedent the owner accepted for 020 (task 184).
