# 454 — Test: e2e for Overview drills, Load more and Report charts/day list

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 452, 453
- **Can run in parallel with:** 455

## Goal
Add Playwright coverage for the new user paths and run the full test suite.

## Context (read only these)
- .claude/tasks/450-455, docs/design/report-drill/DESIGN.md
- web/e2e/overview.spec.ts, report.spec.ts, report-period.spec.ts, web/e2e/fixtures/

## Acceptance criteria
- [ ] e2e (fixture data, made up): Pace bar click (and keyboard Enter) lands on `#report?from=D&to=D` and that day's transactions are listed; Pace table row click does the same; 6-month bar/row lands on `#transactions?month=YYYY-MM`; Where and Tag cards show N rows then more after Load more, no "Other"; Report shows category and tag charts and their table view.
- [ ] Arrange/Act/Assert, one expect per test, no time waits; existing specs updated where the old forecast bars or "Other" row were asserted.
- [ ] `npm --prefix web run test` and `npm --prefix web run e2e` pass.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Changing production code (report failures back to 452/453).

## Result
New `web/e2e/report-overview-drill.spec.ts` (+ fixture `web/e2e/fixtures/drill.ts`, made-up Feb 2026 data, 7 categories/tags): 33 tests. Covers Pace bar real mouse click on the correct bar (3rd-from-fixture bar -> that day), keyboard Enter, zero-day no-nav, table row click, Forecast row not a button, day list on the Report; whole-row click at the right end of a row (table and compact <900px); 6-month bar and row -> `#transactions?month=`; Where/Tag 5 of 7, Load more, no Other, status line hides at all shown, focus on first new row; Report category/tag bar click -> category/tag filter, Other not clickable, table views and row click; single-day card (title, count, other day absent, trend hidden, month action) and range keeps Biggest.
Existing `components.spec.ts` updated (preview chart is now a listbox, sr-only options skipped in 44px check, listbox query scoped).
Not covered in a real browser: touch select-then-button flow (the e2e project is desktop Chrome, no touch) and focus-ring look.
Run: vitest 138 files / 1600 passed; e2e 258 passed, 0 failed; lint clean. No production bug found.
