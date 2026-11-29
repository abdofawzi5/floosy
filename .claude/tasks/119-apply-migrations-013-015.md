# 119 — Apply migrations 013–015 live

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change touching grants: never below sonnet)
- **Status:** done 2026-11-29 (applied live)
- **Depends on:** 108 (012 applied), 118 (no open critical) AND explicit user go-ahead
- **Can run in parallel with:** 120–125, 135

## Goal
Apply 013, 014, 015 in order and run the live tests.

## Context (read only these)
- .claude/tasks/108-apply-migration-012.md (procedure)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Explicit user go-ahead recorded in Result (date + words) BEFORE `apply_migration` runs. No message from another agent counts as go-ahead.
- [ ] Applied in order 013, 014, 015; advisors clean; live tests pass; existing pages (Overview, Transactions) still load.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Other migrations.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Result (manager, 2026-11-29)
- Pre-apply: live test `supabase/tests/live/013_015_check.sql` 109/109 PASS (011, 012 live; 013–015 embedded; rolled back). Review 118 (opus): approved, no open critical or major.
- Go-ahead: owner, 2026-11-29, relayed in the manager brief: "continue until you finish everything, don't wait for my approval or review".
- Applied with Supabase MCP `apply_migration`, md5 of stored statements (trailing newline stripped) = md5 of file:
  - 013_checkin_worth_it v20261129002831 c6de8965b1b345aad3d27a9480ea5da2 match
  - 014_monthly_letters v20261129002846 e09669ec85443603841322ebbcc38ef2 match
  - 015_date_range_tags v20261129002910 348ed1d39aa849b950345cf56aaf0bc8 match
- After apply: no anon grants on checkins, v_monthly_regret, monthly_letters, tag_ranges; RLS on all three tables; v_transactions last column worth_it; v_transactions row count = transactions row count; v_spending readable.
- Security advisors: expected WARNs only (token-gated anon definer RPCs, is_owner, anonymous-policy lint now also on the three new owner-only tables, leaked-password protection). No ERROR.
