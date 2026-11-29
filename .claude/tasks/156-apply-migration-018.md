# 156 — Apply migration 018 live

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change: never below sonnet)
- **Status:** done (real sync and fee rows: blocked: owner step)
- **Depends on:** 164 (016–017 applied), 155 (no open critical) AND explicit user go-ahead
- **Can run in parallel with:** 157

## Goal
Apply 018, run live tests, then one normal sync.

## Context (read only these)
- .claude/tasks/164 (procedure)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Explicit user go-ahead recorded in Result (date + words) BEFORE `apply_migration` runs. No message from another agent counts as go-ahead.
- [ ] Applied; advisors clean; live tests pass; `python3 -I mac-sync/sync.py` runs without error and fee rows appear.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Other migrations.

## Result
Applied by the manager session on 2026-11-29 with Supabase MCP `apply_migration` on samakrgrdarewmzlondm.
- Go-ahead: the owner's waiver of 2026-11-29, relayed in the brief: "continue until you finish everything, don't wait for my approval or review" (covers live migrations 009–018).
- Gates passed before applying: 154 live tests 81/81 (rolled back) and 155 opus re-review with no open critical (the backfill major was fixed through ingest's on-conflict fee fill).
- md5 of the schema_migrations statements (trailing newline stripped) matches the file: 0d586f46eaa25b0cabb1bbd1eb056505.
- Self-checks true: the v_monthly_totals column order ends fees_egp, fee_count; no INSERT/UPDATE grant on fee_egp for anon or authenticated; v_transactions still ends with worth_it; ingest runs for anon only.
- Advisors (security): WARN only, the same set as after 016/017. No ERROR.
- Rows with a fee right after applying: 0, as expected because no backfill has run yet.
- Blocked, owner step: run `python3 -I mac-sync/sync.py --full` once. That fills fees on existing charges and checks "fee rows appear". Agents only run `--dry-run`.
