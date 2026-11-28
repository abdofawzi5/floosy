# 146 — Verify: monthly letter end to end

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** todo
- **Depends on:** 145 (no open critical)
- **Can run in parallel with:** 147–149

## Goal
Check 124, 142–144 criteria; live: run the skill once for a past month, approve, see it in the app.

## Context (read only these)
- .claude/tasks/124, 142–145
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
