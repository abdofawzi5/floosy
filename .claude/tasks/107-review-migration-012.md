# 107 — Review migration 012 and its tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus (grants/policies review: opus)
- **Status:** todo
- **Depends on:** 106
- **Can run in parallel with:** 109, 150, 097–103

## Goal
Review 012 and its tests. Read-only.

## Context (read only these)
- supabase/migrations/012_feature_flags.sql
- supabase/tests/*.sql (012 parts)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: validation function immutable and correct; no wider grant than `update(features)`; policies owner-only; no anon access.
- [ ] Findings graded; criticals go back to 105.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
