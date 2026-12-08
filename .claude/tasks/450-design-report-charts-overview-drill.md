# 450 — Design: Report charts per category/tag, Overview day/month drill, Load more

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** approved by owner 2026-12-08 (all recommended defaults)
- **Depends on:** none
- **Can run in parallel with:** none (451-453 wait for owner approval of this design)

## Goal
Design five owner-requested changes in one folder, `docs/design/report-drill/`, so the owner approves them together before any build:
1. Report (`#report`): for the selected period, a chart of spend per category and a chart of spend per tag, with their sums (table view).
2. Overview "This month so far" (PaceCard): one bar per day = that day's total (not the running sum). Clicking a day opens `#report?from=D&to=D`. Table view stays; its day rows are clickable to the same place.
3. Overview "Last 6 months" (SixMonthCard): clicking a month bar or table row opens `#transactions?month=YYYY-MM`.
4. Overview "Where it went" (WhereCard): no top 5 + "Other" fold; first N rows, then a "Load more" button; highest spend first.
5. Overview "Spending by tag" (TagCard): same as 4.

## Context (read only these)
- docs/design/report/DESIGN.md and docs/design/dashboard/DESIGN.md (section "Charts on Overview") for the current look and rules
- web/src/features/report/ReportView.tsx, ReportRanks.tsx, ReportBiggest.tsx, ReportTrend.tsx
- web/src/features/overview/TrendChartCard.tsx, CategoryChartCard.tsx
- web/src/components/BarChart.tsx, DataTable.tsx, RankList.tsx, ChartCard.tsx (the only chart/table/list components; extend, never fork)
- Facts checked by planner: BarChart is one focusable `role="img"` element; arrow keys / Home / End / hover select a bar; it has no click today. DataTable rows are not interactive; below 900px it renders a card list. RankList folds via `top` + `makeOther`; Overview items already come sorted by spend (largest first). `reportCalc.biggest()` keeps only rows with `spend_amount > 0` and the top 5, so it does NOT list a whole day today. The Transactions page filters by month only.

## Decisions the design must make (planner recommendation in brackets)
- Report charts: which rows (all categories/tags largest first, or the same top 5 + Other the rank cards use) and what the bar tick shows when names are long. [ChartCard + BarChart, same fold as the rank cards, tick = short label or %, as Overview's ShareCard does; table view lists name, amount, count.] Where they sit relative to the rank cards. Whether a bar click drills (same target as the rank row) [yes, reuses the BarChart option from 451].
- Single-day Report: how the day's transactions show. [When from == to, ReportBiggest becomes "Transactions on <day>": every row of that day in the current filters, all kinds, newest first, same TxRow look, non-spend muted with its chip. Longer ranges unchanged.] Empty day = the existing empty state.
- Pace card: forecast. [No forecast bars. The month-end forecast stays as text in the subtitle (existing `paceSub`); the "Forecast" row stays in the table, not clickable. Days after today show no bar.] Which days are clickable [only days with spend > 0, and only past/today].
- BarChart click and keyboard model: mouse click on a bar, and Enter/Space on the selected bar, both activate; how the role/label changes so a screen reader knows bars open something; visible hint text (e.g. "Select a day to see its transactions").
- DataTable clickable rows: whole row is the target on desktop and in the compact card list; keyboard (Tab to a row, Enter opens); focus ring; aria label per row.
- Load more: N for the first page and per click [5 and +5], button label, what happens to the card's existing header action, the "Other" row disappears. RankList keeps working without paging for callers that do not opt in.
- EN + AR strings for every new text.

## Acceptance criteria
- [ ] `docs/design/report-drill/DESIGN.md` covers items 1-5 and answers every decision above, each with its reason.
- [ ] Clickable prototype `docs/design/report-drill/prototype.html`: light + dark, EN + AR (RTL), mobile + desktop; shows the Report with both new charts, a single-day Report, the daily Pace card with a clicked day, the 6-month click, and Load more on both lists.
- [ ] Names the exact new options per shared component (BarChart, DataTable, RankList) with their props; no screen-specific text or logic in them.
- [ ] Accessibility notes: keyboard path for every click, 44px targets, focus visible, aria labels.
- [ ] Made-up sample data only (no real amounts or merchants).
- [ ] Task Status/Result updated; one WORKLOG entry. Status ends "design done, awaiting owner approval".

## Out of scope
- Any code in web/src. Transactions page filters (day filter is not added; the Report shows the day).
- Overview ShareCard, Report merchant ranks, KPIs and trend chart (unchanged unless the design says why).

## Result
Design in `docs/design/report-drill/` (DESIGN.md + prototype.html). Open decisions marked [CONFIRM] in section 9. Approval not yet recorded; 451-453 wait for it.
