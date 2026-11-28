# 163 — Security review: migrations 016–017

- **Role:** reviewer
- **Complexity:** complex   → model: opus (token-gated RPC, RLS: opus)
- **Status:** todo
- **Depends on:** 162
- **Can run in parallel with:** 165, 169

## Goal
Review 016–017 and tests. Read-only.

## Context (read only these)
- supabase/migrations/016_*.sql, 017_*.sql, supabase/tests/*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: token isolation (sync vs shortcut), fail-closed, definer hygiene, abuse limits (cap, length, one row), statement rows cannot bypass the guard, ingest() untouched.
- [ ] Findings graded; criticals to 160/161.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
