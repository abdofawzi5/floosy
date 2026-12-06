# 405 — Verify Merchants and Accounts

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 404
- **Can run in parallel with:** 384, 390, 395, 400, 410, 416

## Goal
Pass/fail of tasks 401–403.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/401-*.md to 404-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 401–403 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
