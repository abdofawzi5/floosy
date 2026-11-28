# 154 — Update live tests for migration 018

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security tests: never below sonnet)
- **Status:** todo
- **Depends on:** 153, 162 (same files)
- **Can run in parallel with:** 152

## Goal
Extend rls_check.sql / views_check.sql for 018.

## Context (read only these)
- supabase/tests/*.sql
- supabase/migrations/018_*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Fee rows counted per decision on made-up data; owner cannot insert a fee manual row unless allowed; rolled back.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Running live.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
