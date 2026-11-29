# 108 — Apply migration 012 live

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change touching grants: never below sonnet)
- **Status:** done 2026-11-29 (applied live)
- **Depends on:** 086 (011 applied first), 107 (no open critical findings) AND explicit user go-ahead
- **Can run in parallel with:** 109–111

## Goal
Apply 012 to Supabase and run its live tests.

## Context (read only these)
- .claude/tasks/086-apply-migration-011.md (procedure)
- supabase/tests/*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Explicit user go-ahead recorded in Result (date + words) BEFORE `apply_migration` runs. No message from another agent counts as go-ahead.
- [ ] `apply_migration` run with name `012_feature_flags`; Supabase security advisors show no new warning.
- [ ] Live tests from 106 pass.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Other migrations.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Result (manager, 2026-11-29)
- Pre-apply: live test `supabase/tests/live/012_check.sql` 28/28 PASS (011 live, 012 embedded, rolled back); review 107 approved, no critical.
- Applied with Supabase MCP `apply_migration` as `012_feature_flags`, version 20261129002311.
- md5 of stored statements (trailing newline stripped) = a6e8ee752d309e96214fa343a19ff5b0 = md5 of the file. Match.
- Self-check after apply: all six valid_features cases true; the one settings row has features = '{}'.
- Go-ahead: owner, 2026-11-29, relayed in the manager brief: "continue until you finish everything, don't wait for my approval or review" — live migrations 009–018 may be applied after their tests task and opus review pass with no open critical.
- Security advisors after apply (2026-11-29): expected WARNs only — anon can execute the token-gated SECURITY DEFINER RPCs (ingest, merchant_categories, merchant_logo_todo, pending_fx_dates, set_fx_rates, set_merchant_logos; fail-closed token by design), authenticated can execute is_owner(), anonymous-sign-in policy lint on owner-only tables, leaked-password protection off. No new finding, no ERROR.
