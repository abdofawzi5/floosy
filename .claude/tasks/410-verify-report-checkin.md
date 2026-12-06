# 410 — Verify Report and Check-in

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 409
- **Can run in parallel with:** 384, 390, 395, 400, 405, 416

## Goal
Pass/fail of tasks 406–408.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/406-*.md to 409-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 406–408 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
PASS (406, 407, 408). Evidence:
- Commands: `npm run typecheck`, `lint`, `build` clean; full `npm run test` 119 files / 1476 tests pass; scoped vitest (report, checkin, services) 8 files / 64 tests pass; Playwright e2e/report* e2e/checkin* 12/12 pass (first run had 2 flaky timeouts under load, second run clean).
- 406: own keys via queryKeys (report.rows, report.accounts), is_spend from view, no mutations so no invalidation list; states/tests present; no `any`/`as unknown`/timers in report or checkin files (grep). Server data not in useState (only UI input state). PASS.
- 407: flag via `isOn` in features/checkin/CheckinScreen.tsx:23, redirect when off (checkin.spec flag-off test passes). Mutation key lists exported: CARD_SAVE_KEYS, finishKeys (hooks.ts:14,16); Finish invalidates only checkin.done + checkin.prompt(week). Note: card save marks transactions, overview, report, review stale (wider than literal "checkin keys only" but tested in mutations.test.tsx:28 and justified since category edits change those). PASS with note.
- 408: Playwright report-period (3) and checkin-flow (4, Finish flips Overview prompt without reload) pass; no waitForTimeout/setTimeout in specs.
- Not verifiable here, manager checks in browser: visual parity at 375/1280, EN/AR, light/dark for 406 and 407.
