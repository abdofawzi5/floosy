# 170 — Verify: iPhone cash Shortcut works

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** todo
- **Depends on:** 164, 169, 163 (no open critical)
- **Can run in parallel with:** 171, 172

## Goal
Check 161 and 169 criteria; the user runs the Shortcut once and once with the flag off.

## Context (read only these)
- .claude/tasks/161, 163, 169
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Flag on: one cash row saved with the right category rule; flag off: refused; wrong token: refused.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- Shortcut category: from the existing rules on the description; no match = uncategorised, so it shows in the weekly check-in. Amount cap EGP 20,000.
