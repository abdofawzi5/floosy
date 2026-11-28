# 172 — Verify: categorise skill

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** todo
- **Depends on:** 171, 103
- **Can run in parallel with:** any

## Goal
Check 171 criteria with one live run on a few uncategorised merchants (user approves).

## Context (read only these)
- .claude/tasks/171
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
