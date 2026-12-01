# 261 — Apply migrations 026 and 027, run live checks, update ARCHITECTURE

- **Role:** executor
- **Complexity:** complex   → model: opus (moves live rows; grants/RLS on the live DB; never below sonnet)
- **Status:** partial (026 and 027 applied, both live checks pass; rls_check.sql and views_check.sql not run; advisor WARNs need owner acceptance)
- **Depends on:** 260 (no open critical/major findings), **owner go-ahead to apply to the live DB**
- **Can run in parallel with:** 257, 262

## Goal
Apply `026_cash_account.sql` then `027_account_tags.sql` to project `samakrgrdarewmzlondm` with MCP `apply_migration`, run their live checks and the general SQL checks, and record the change in `docs/ARCHITECTURE.md`.

## Context (read only these)
- `.claude/tasks/258-…`, `259-…`, `260-…` (Results)
- The two migrations, `supabase/tests/live/026_check.sql`, `027_check.sql`, `supabase/tests/live/README.md`
- `docs/ARCHITECTURE.md` → Main modules (schema row), Data model, Security, Decisions

## Acceptance criteria
- [ ] The owner's go-ahead is quoted in Result before anything is applied.
- [ ] Applied in order as `cash_account` then `account_tags`; `list_migrations` shows them after 025.
- [ ] Pass lines pasted (no real data) for `026_check.sql`, `027_check.sql`, `supabase/tests/rls_check.sql`, `supabase/tests/views_check.sql`.
- [ ] A count-only query confirms 0 manual `cash_expense` rows with a null account (no amounts or text printed).
- [ ] Security advisors: no new warning for `account_tags`, `v_accounts` or `accounts`; any warning is quoted for the owner.
- [ ] `docs/ARCHITECTURE.md`: schema row says 001–027 applied; Data model lines for 026 and 027; Security owner-rights line mentions `account_tags` (select/insert/delete) and `accounts.label` update; dated Decisions: "Cash is a real account (`cash`); manual cash rows carry it, the guard fills it when a client sends none" and "Account tags are view-computed, like category and date-range tags".
- [ ] Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing the migrations. A failing check stops the task and goes back to 258/259.

## Result
Executor, 2026-12-01.
- Owner go-ahead, asked "Migrations 026 (Cash account) and 027 (account tags, rename) passed review and pre-checks. Apply them to the live database now?", answered "Yes, apply now" (2026-12-01). Quoted before anything was applied.
- Embeds verified first: `check_embed.py` says 026_cash_account.sql IDENTICAL, 027_account_tags.sql IDENTICAL.
- 026 pre-check (embedded): `026 PASS: 27 assertions, 0 FAIL (migrations: 026:embedded)`.
- Applied `cash_account` (exact 026 body). Rerun: `026 PASS: 27 assertions, 0 FAIL (migrations: 026:live)`.
- 027 pre-check (embedded): `027 PASS: 42 assertions, 0 FAIL (migrations: 027:embedded)`.
- Applied `account_tags` (exact 027 body). Rerun: `027 PASS: 42 assertions, 0 FAIL (migrations: 027:live)`.
- Note: the live reruns sent the same assertions with header comments dropped and the (skipped) embed body replaced by a raise, since the embed is not executed once live.
- `list_migrations`: ... `025_review_recent_only`, `cash_account`, `account_tags` (in order, after 025).
- Count-only check: manual cash_expense rows with null account = 0; rows on `cash` that are not manual cash_expense = 0; accounts with a label = 0; account_tags rows = 0.
- NOT run: `supabase/tests/rls_check.sql` (149 KB) and `supabase/tests/views_check.sql` (78 KB). Too large to send through execute_sql in this session (same as task 247; no psql or supabase CLI locally). Owner to run both in the Supabase SQL editor and paste the REPORT lines here. 026_check and 027_check cover the new grants, RLS, guard and views.
- Security advisors: new WARN `auth_allow_anonymous_sign_ins` (lint 0012) for `public.account_tags` ("Policies include `{owner_delete,owner_select}`") and for `public.accounts` (now "`{owner_select,owner_update}`"). Same WARN already present for every owner table (categories, tags, transactions, ...): policies are `to authenticated`, an anonymous sign-in would be `authenticated`, and every policy requires `is_owner()`. Owner to accept. No warning for `v_accounts`. Other WARNs (security definer RPCs, leaked password protection) are unchanged from before.
- `docs/ARCHITECTURE.md`: schema row 001–027 applied; Data model lines for 026 and 027; Security owner-rights line has `account_tags` select/insert/delete and `accounts.label` update; two dated Decisions added.
- Not committed (main session commits).
