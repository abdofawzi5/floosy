# 106 — Update rls_check.sql and views_check.sql for migration 012

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security tests: never below sonnet)
- **Status:** todo
- **Depends on:** 105, 084 (084 edits the same two files)
- **Can run in parallel with:** 097–104, 109, 150

## Goal
Extend the live test scripts for 012.

## Context (read only these)
- supabase/tests/rls_check.sql, supabase/tests/views_check.sql
- supabase/migrations/012_feature_flags.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Tests: owner can set a known flag true/false; unknown key, non-boolean value, and non-object are rejected; anon and a non-owner authenticated user cannot read or update `features`.
- [ ] Scripts stay rolled back (no data left behind).
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Running them live (108 does).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
