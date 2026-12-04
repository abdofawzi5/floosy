# 317 — Tests: Report page

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 313, 314 (same test file)
- **Can run in parallel with:** none

## Goal
Screen-level tests for the Report page and a full suite run.

## Context (read only these)
- .claude/tasks/302, 309–313
- web/tests/screens-smoke.test.mjs

## Files touched
web/tests/screens-smoke.test.mjs (or a new web/tests/report-screen.test.mjs)

## Acceptance criteria
- [ ] Report renders with made-up rows for a range and shows KPI cards, trend, breakdowns, biggest transactions.
- [ ] Hash params restore the selection (`from`, `to`, `cat`, `tag`, `merchant`); a filter that matches nothing shows the empty state.
- [ ] Paging: stub returns 1000 rows then 3; all 1003 are used.
- [ ] Failing read shows the error state with retry.
- [ ] Only made-up data.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Fixing production code.

## Result
