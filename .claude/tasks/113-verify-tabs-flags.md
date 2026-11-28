# 113 — Verify: Settings tabs and feature flags

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** todo
- **Depends on:** 112 (no open critical), 108
- **Can run in parallel with:** 114–125

## Goal
Check 104–111 acceptance criteria in a browser (375 and 1280, EN/AR, light/dark) and live (a flag toggle persists after reload).

## Context (read only these)
- .claude/tasks/104..112
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail with evidence.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
