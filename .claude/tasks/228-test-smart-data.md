# 228 — Test: smart-data picks

- **Role:** tester
- **Complexity:** normal   → model: sonnet (unit tests)
- **Status:** todo
- **Depends on:** 225, 226, 227
- **Can run in parallel with:** none

## Goal
Extend and run tests for the built picks (edge cases: no data, one month only, currency mix, hidden rows, pending USD rows).

## Context (read only these)
- web/tests/, mac-sync/tests/, .claude/tasks/225-*.md … 227-*.md

## Acceptance criteria
- [ ] Edge cases above covered for each pick.
- [ ] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Production code changes.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
