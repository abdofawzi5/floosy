# 168 — Verify: statement import end to end

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** todo
- **Depends on:** 167 (no open critical), 164
- **Can run in parallel with:** 169–172

## Goal
Check 160, 165, 166 criteria. Live check: no made-up rows go into the live DB; the user runs one real import with the skill and confirms the new-row count matches what they approved.

## Context (read only these)
- .claude/tasks/160, 165–167
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail; user confirmation recorded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- Statement match window: ±3 days (same account, currency, amount). Each import is one batch with an id; a mistaken import can be undone as a whole batch (owner-only delete of statement rows by batch id). Single statement rows are not deletable one by one.
