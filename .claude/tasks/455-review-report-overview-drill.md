# 455 — Review: shared options, Overview drills, Report charts (451-453)

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** done (changes requested: 2 major)
- **Depends on:** 451, 452, 453
- **Can run in parallel with:** 454

## Goal
Read-only review of the 451-453 diff against the approved design and CLAUDE.md code rules.

## Context (read only these)
- `git diff` of 451-453, docs/design/report-drill/DESIGN.md, CLAUDE.md → Code rules

## Acceptance criteria
- [ ] Checked: one shared component per element (no forked bar chart, table or list); components hold no screen text/logic; logic in services; callers without the new options unchanged.
- [ ] Checked: keyboard and screen-reader path for every new click; RTL (arrow keys, Load more placement); EN + AR strings complete.
- [ ] Checked: `paceView` edge cases (first day of month, closed month, today with zero spend, USD factor `k`); single-day report with filters.
- [ ] Findings listed by severity with file:line; critical ones sent back to the executor of that task.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Editing code.

## Result
Critical: none.
Major:
1. web/src/components/DataTable.tsx:~153 row button ::after inset:0 is confined to the button: MUI ButtonBase root has position:relative (ButtonBase.js:53), so the "whole row" is not the click target. Fix: add position:'static' to the ButtonBase sx (row/Paper is already position:relative). jsdom cannot see this; check in e2e.
2. Single-day list is spend-only (reportData.ts:15 `.neq('spend_amount',0)` drops zero-amount rows; reportCalc.select/isSpending drops non-expense rows). Count and title "Transactions on X" will disagree with the Transactions page. Not a data-loss bug. Smallest fix: copy only, EN+AR: title "Spending on {d}", count "{n} purchases" (reportStrings day_title/day_n/day_n1), and note deviation to owner. Full design fix = day-scoped fetch from v_transactions without the neq filter, unfiltered by isSpending, plus greyed non-spend rows: new task.
Minor:
- RankList.tsx:~231 paging resets only when rows.length changes; same-length month switch keeps the expanded count (design: reset on new rows).
- RankList status line "Showing 3 of 3" shows even when there is nothing to load.
- BarChart.tsx readout on a zero day reads "No spending that day · EGP 0.00" (redundant); design: only the text.
- reportStrings rc_help differs from design wording (shorter); fine if owner ok.
- No tests seen for ReportCharts.tsx or ReportBiggest day mode (task 454).
Checked OK: no forked components; callers without onSelect/onRowClick/page unchanged; logic in services (paceView, rankChart, newestFirst); keyboard path (Enter/Space, arrows flip in RTL, aria-disabled options); touch two-step; EN+AR keys complete (t_count exists); paceView: first day, closed month (day=dim, end null), today with zero spend (not selectable), USD k applied to that and run, forecast row disabled.
