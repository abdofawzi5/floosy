# 230 — Verify: smart-data picks

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** todo
- **Depends on:** 229 (no open critical/major)
- **Can run in parallel with:** none
- **Owner approval:** Owner checks the picks on the live site.

## Goal
Pass/fail of 225–228; owner live check.

## Context (read only these)
- .claude/tasks/225-*.md … 228-*.md

## Acceptance criteria
- [ ] Every criterion marked pass/fail with evidence.
- [ ] Owner live check recorded as an owner step.
- [ ] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Fixing anything.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
