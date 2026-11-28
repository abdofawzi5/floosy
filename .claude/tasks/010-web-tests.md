# 010 — Tests for web pure logic

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 007
- **Can run in parallel with:** 008, 009 (different files)

## Goal
Unit tests for `web/screens/overview-calc.js` using Node's built-in test runner (no npm).

## Files
- `web/tests/overview-calc.test.js`

## Acceptance criteria
- [ ] `node --test web/tests/` passes.
- [ ] Covers: `prevMonth` across January; `delta` with previous = 0 / null; `forecast` on day 1 and last day; `monthTotals` with null columns (no NaN).
- [ ] Made-up numbers only.
- [ ] CLAUDE.md `Test:` command line updated to list `node --test web/tests/` and `supabase/tests/rls_check.sql` (one-line edit).

## Out of scope
- Browser/E2E tests, test frameworks.

## Result
<!-- Filled by the agent when done. -->
