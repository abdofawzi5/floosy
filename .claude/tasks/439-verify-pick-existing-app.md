# 439 — Verify: pick an existing app

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** todo
- **Depends on:** 438
- **Can run in parallel with:** none

## Goal
Check 434-438 acceptance criteria and run all checks.

## Context (read only these)
- Task files 434-438

## Acceptance criteria
- [ ] Every criterion in 435-437 passes.
- [ ] `npm --prefix web run typecheck|lint|test|build|e2e` pass.
- [ ] Final step: main session commits and pushes to main.

## Out of scope
- Fixes (send back to executor).

## Result
