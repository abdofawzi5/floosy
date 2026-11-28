# 155 — Review migration 018, its tests and the parser change

- **Role:** reviewer
- **Complexity:** complex   → model: opus (constraints + ingest path: opus)
- **Status:** todo
- **Depends on:** 152, 154
- **Can run in parallel with:** 157

## Goal
Review 152–154. Read-only.

## Context (read only these)
- mac-sync/parse.py diff, tests
- supabase/migrations/018_*.sql, supabase/tests/*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: ingest() unchanged and accepts new rows; totals change only as decided; no real data in tests.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
