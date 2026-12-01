# 188 — Test: smoke-render every screen with a stubbed db

- **Role:** tester
- **Complexity:** normal   → model: sonnet (tests for a whole module set)
- **Status:** done
- **Depends on:** 187
- **Can run in parallel with:** none

## Goal
Stop this class of bug: a node test that imports every module in `SCREENS` (web/app.js) and renders each one with a stubbed `db` and DOM, so a broken import or a throw on a normal row shape fails CI.

## Context (read only these)
- web/app.js (`SCREENS`), web/tests/ (existing style), the regression test from 187, .github/workflows/deploy.yml (runs `node --test web/tests/`)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] `web/tests/screens-smoke.test.mjs` (or extend 187's harness) imports every screen in `SCREENS` and calls `render()`; it fails on any thrown error.
- [x] Stub rows are made up and include migration 020 columns (`edited`, `bank_values`, `hidden`).
- [x] Test checks every runtime import target is a deployed file (not matched by web/.vercelignore).
- [x] Reverting 187's fix makes this test fail (shown in Result).
- [x] Tests pass: `node --test web/tests/`
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Production code changes (report bugs found; do not fix them).

## Result
Added `web/tests/screens-smoke.test.mjs`: parses SCREENS from web/app.js, stubs db (made-up rows incl. edited/bank_values/hidden; checkin flag on) and a minimal DOM, renders all 6 screens, fails on throw, empty output or `.notice` error state. Also walks every import (static + dynamic) from app.js and each screen and asserts the file exists and is not excluded by web/.vercelignore.
Revert check: with 187's fix undone, overview and transactions fail with `TypeError: search?.addEventListener is not a function`. Fix restored afterwards.
`node --test web/tests/`: 45 pass, 0 fail. No production code changed; nothing committed.
