# 156 — Apply migration 018 live

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change: never below sonnet)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
