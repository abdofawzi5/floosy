# 319 — Verify: Report page

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** todo
- **Depends on:** 318 (no open critical findings)
- **Can run in parallel with:** none

## Goal
Pass/fail every acceptance criterion of tasks 302, 309–313 and 317.

## Context (read only these)
- .claude/tasks/302, 309–313, 317, 318

## Acceptance criteria
- [ ] Each criterion marked pass/fail with evidence.
- [ ] `node --test web/tests/` and `node web/combobox.check.mjs` pass.
- [ ] Result states pass or fail; on pass, the main session commits and pushes to `main`.

## Out of scope
- Fixing anything.

## Result
