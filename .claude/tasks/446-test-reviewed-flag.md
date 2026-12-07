# 446 — Test: reviewed flag end to end

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 444, 445
- **Can run in parallel with:** none

## Goal
Playwright coverage of the whole flow, plus any unit gaps left by 443-445.

## Context (read only these)
- Task files 441-445 (Acceptance + Result), `docs/design/reviewed-flag/DESIGN.md`
- web/e2e/ (fixtures/tables.ts, transactionsFlow.ts, support/writes.ts, existing specs for the pattern)

## Acceptance criteria
- [ ] e2e fixtures carry `reviewed` on transaction rows (made-up data only).
- [ ] e2e: Review page → mark one transaction reviewed → it leaves the section, and the write is one PATCH on that id only.
- [ ] e2e: Transactions page → open a reviewed row → edit controls disabled with the explanation → Mark not reviewed → controls enabled.
- [ ] e2e: same as above for a `manual:<uuid>` row (detail opens, unmark works, id keeps the colon in the request).
- [ ] e2e: a write rejected with the 441 lock error shows the lock message (mocked response).
- [ ] Specs follow the rules: Arrange/Act/Assert, one `expect`, no time waits.
- [ ] `npm --prefix web run test`, `e2e`, `typecheck`, `lint`, `build` pass (6 known unit failures excepted); results in Result.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Changing production code (report failures back to the executor task).

## Result
Added `web/e2e/reviewed-flag.spec.ts` (10 tests, made-up rows, mocked Supabase): Review section lists/removes a marked row and sends one PATCH for that id; Transactions detail of a reviewed bank row shows the lock notice, Save disabled, Mark not reviewed re-enables Save; same for a `manual:<uuid>` row (Edit, colon kept in the PATCH id); a 400 P0001 `transaction_reviewed` reply shows the lock toast.
Results: typecheck, lint, build clean; vitest 1571/1571 (137 files); e2e 226/226; mac-sync unittest OK.
Not covered: no unit test for useReviewPage allClear (no hook harness; e2e does not hit the all-clear screen); dialog not tried in a real, unmocked browser; no fixture file (rows built inline in the spec).
