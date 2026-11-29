# 037 — Tests for the web pure logic

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 025, 028, 029, 030 (and 034 if it adds `subscriptions-calc.js`)
- **Can run in parallel with:** 031–036 (different files)
- **Supersedes:** 010

## Goal
Unit tests with Node's built-in test runner (no npm) for every pure module in `web/`.

## Context (read only these)
- `web/format.js`, `web/screens/overview-calc.js`, `web/screens/chart-trend-calc.js`, `web/screens/chart-category-calc.js` (and `subscriptions-calc.js` if it exists)
- The Files sections of tasks 025, 028, 029, 030

## Acceptance criteria
- [ ] `node --test web/tests/` passes.
- [ ] Covers: `prevMonth` across January; `cairoNoon` in summer and winter time; `money` EN/AR for EGP and USD with Western digits; `largestRemainder` sums to 100 (ties, one item, zeros); `totals` with null columns (no NaN); `delta` with previous 0 or null; `forecast` on day 1 and the last day; `convert` with a null rate; `rateNotice` all three states; `cumulative` ends at the month total; `donutSlices` (<3% grouping, more than 7 slices, fewer than 3 → list only); `budgetState` all three.
- [ ] Made-up numbers only.
- [ ] CLAUDE.md `Test:` line lists `node --test web/tests/`, `python3 -I -m unittest discover mac-sync/tests`, `supabase/tests/rls_check.sql` and `supabase/tests/views_check.sql` (one-line edit).

## Out of scope
- Browser or E2E tests, test frameworks.

## Result
web/tests/*.test.mjs (7 files, 32 tests): format, overview-calc, chart trend+category, checkin-calc, tag-range-calc, cash-check splitCash/cashCheck, heatmap, left-today, sub-watch, sub-group. All criteria covered. `node --test web/tests/` 32/32 pass; mac-sync unittest 25 OK. Skipped: fees.js (other agent), color-utils/rating (DOM/no calc). No source bugs found. CLAUDE.md Test line updated.
