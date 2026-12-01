# 247 — Apply migration 024 and run its live check

- **Role:** executor
- **Complexity:** normal   → model: sonnet (never below sonnet: grants/RPC on the live DB)
- **Status:** partial (applied and 024 check passed; rls_check.sql and views_check.sql not run here; advisor criterion not met as written, see Result)
- **Depends on:** 246 (no open critical/major findings), **owner go-ahead to apply to the live DB**
- **Can run in parallel with:** 248, 249

## Goal
Apply `024_merge_merchants.sql` to Supabase project `samakrgrdarewmzlondm` with the MCP `apply_migration`. Run its live check and the existing SQL checks. Record the new schema in the architecture doc.

## Context (read only these)
- `.claude/tasks/245-merge-merchants-migration.md`, `.claude/tasks/246-review-merge-merchants-migration.md` (Result)
- `supabase/migrations/024_merge_merchants.sql`, `supabase/tests/live/024_check.sql`, `supabase/tests/live/README.md`
- `docs/ARCHITECTURE.md` → Main modules (schema row), Data model, Security, Decisions

## Acceptance criteria
- [ ] The owner's go-ahead is quoted in Result before anything is applied.
- [ ] 024 is applied as `merge_merchants`. `list_migrations` shows it after 023.
- [ ] These checks pass on the live DB, and Result pastes the pass lines (no real data):
  - `supabase/tests/live/024_check.sql`;
  - `supabase/tests/rls_check.sql`;
  - `supabase/tests/views_check.sql`.
- [ ] Supabase security advisors show no new warning for `merge_merchants` or `v_merchants`.
- [ ] `docs/ARCHITECTURE.md` is updated:
  - the schema row says 001–024 are applied;
  - a Data model line describes 024;
  - the Security owner-rights line mentions `merge_merchants` (owner-only, permanent);
  - a dated Decision line records: merge is a permanent rewrite, not an alias, plus the two ingest re-create limits.
- [ ] Status and Result are updated. One WORKLOG entry is appended with `>>`.

## Out of scope
- Editing the migration. If a check fails, stop and send it back to 245.

## Result
- Owner go-ahead (quoted, 2026-12-01): "Yes, apply 024".
- Applied with apply_migration name `merge_merchants`. list_migrations shows it after 023_unusual_spend_flag.
- Live md5(prosrc) of transactions_guard, merge_merchants and ingest match the function bodies in `supabase/migrations/024_merge_merchants.sql`.
- `supabase/tests/live/024_check.sql`: first run failed only on a collation-dependent sort in pg_temp.snap() (the DB sorts 'zztest-…' before 'ZZTEST:…'). Main session added `collate "C"` to that one order by. Rerun: `024 PASS: 43 assertions, 0 FAIL (migrations: 024:embedded)`.
- Security advisors: one new WARN, `authenticated_security_definer_function_executable` for `merge_merchants`. Intended: `is_owner()` is its first statement, same as `delete_statement_batch`. No warning for `v_merchants`. This does NOT meet the criterion "no new warning for merge_merchants" as written; owner to accept.
- NOT run: `supabase/tests/rls_check.sql` (149 KB) and `supabase/tests/views_check.sql` (77 KB). Too large for execute_sql in this session. They cover 003–021; 024_check covers 024's grants and RLS. Owner to run both in the Supabase SQL editor and paste the pass lines here.
- `docs/ARCHITECTURE.md` updated: schema row (001–024 applied), Data model 024 bullet, Security owner-rights sentence for `merge_merchants`, dated 2026-12-01 Decision (permanent rewrite, not an alias; the two ingest/sync re-create limits).
- Not committed. Database not touched by this paperwork step.
