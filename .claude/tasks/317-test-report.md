# 317 — Tests: Report page

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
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
- [x] Report renders with made-up rows for a range and shows KPI cards, trend, breakdowns, biggest transactions.
- [x] Hash params restore the selection (`from`, `to`, `cat`, `tag`, `merchant`); a filter that matches nothing shows the empty state.
- [x] Paging: stub returns 1000 rows then 3; all 1003 are used.
- [x] Failing read shows the error state with retry.
- [x] Only made-up data.
- [x] Tests pass: `node --test web/tests/`

## Out of scope
- Fixing production code.

## Result
Added 9 tests to web/tests/screens-smoke.test.mjs (section "317"; stubs ResizeObserver and El.click, made-up rows only):
- render with rows: 4 KPIs, trend chart, 3 breakdown lists, biggest list; income/null-amount/out-of-range rows excluded, refund reduces total but not count.
- DESIGN tester check: unfiltered total == isSpending+select sum for the same dates, incl. Cairo midnight edges.
- hash restore (range, cat, tag, merchant), unknown ids dropped, state written back; only-unknown ids = no filter.
- filter matching nothing -> empty state; Clear brings rows back.
- bad/missing range -> This month.
- USD mode: month without rate listed in notice, its rows excluded, totals right.
- paging: 1000 then 3 rows, ranges [0,999],[1000,1999], 1003 used; short first page = one read.
- failing read -> error state; Try again reloads.
Result: `node --test web/tests/` 369 pass, 0 fail; mac-sync unittest 41 OK. No production bug found.
