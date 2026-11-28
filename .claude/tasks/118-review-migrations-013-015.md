# 118 — Review migrations 013–015 and their tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus (RLS, guard trigger, view change: opus)
- **Status:** todo
- **Depends on:** 117
- **Can run in parallel with:** 120–125, 135, 150

## Goal
Review 013–015 and tests. Read-only.

## Context (read only these)
- supabase/migrations/013_*.sql–015_*.sql
- supabase/tests/*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: guard still blocks every SMS column except category, note, rate, worth_it; views keep columns and grants; no anon access; regret view uses security_invoker.
- [ ] Findings graded; criticals to 114/115/116.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
