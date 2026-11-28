# 129 — Verify: check-in and worth-it

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** todo
- **Depends on:** 128 (no open critical)
- **Can run in parallel with:** 133–138

## Goal
Check 120, 126, 127 criteria in a browser and live.

## Context (read only these)
- .claude/tasks/120, 126, 127, 128
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail with evidence; `checkin_calc` selfCheck passes.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
