# 070 — Verify: dropdown acceptance

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** todo
- **Depends on:** 069 (and any fixes)
- **Can run in parallel with:** none

## Goal
Check tasks 063–068 acceptance criteria and pass/fail each.

## Context (read only these)
- Task files 063–069, the files they name

## Acceptance criteria
- [ ] Every checkbox in 064–068 is checked against the code (grep for select, innerHTML, style=; keys and ARIA attributes present).
- [ ] Open call sites found: transactions (4), cash dialog, Review, month picker, Settings currency, and 032 (detail) once built.
- [ ] Review 069 has no open critical findings.
- [ ] Pass/fail table in Result.

## Out of scope
- Fixing anything.

## Result
