# 302 — Design: Report page (date range + filters, charts and cards)

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** designed, waiting for user approval
- **Depends on:** 301 (approved; reuse its KPI card and ranked-list component)
- **Can run in parallel with:** none

## Goal
Design a new "Report" page: the user picks a from/to date and optionally filters by categories, tags and merchants; the page shows KPI cards and charts for that selection. Output in `docs/design/report/`. The user approves before build tasks 309–313 start.

## Context (read only these)
- docs/design/overview-kpis/DESIGN.md (from 301: KPI card, ranked-list component)
- web/ui.js exports (`monthPicker`, `segmented`, `card`, `dataTable`, `chipOf`, `tagToggles`, `field`, `pageHeader`), web/combobox.js (`combobox`: single select today, `chip` option)
- web/screens/overview-charts-trend.js (`switchable`, `fit`, `grid`: chart card with "View as table" toggle) and chart-trend-calc.js (`niceMax`)
- web/screens/settings-tags.js lines 89–100 (current From/To native date inputs, not a shared component)
- web/screens/transactions.js line ~49 (tag filter), and its category/merchant filter params (for drill-down links)
- web/app.js (`NAV`, `TABS`, `SCREENS`) for where the page sits in navigation

## Acceptance criteria
- [ ] `docs/design/report/DESIGN.md` plus a clickable prototype in the same folder; light + dark, EN + AR (RTL), mobile + desktop.
- [ ] Range picker: from/to dates (Cairo calendar days, both inclusive) plus quick presets (e.g. this month, last month, last 3 months, this year). Defines ONE shared date-range component (options: from, to, onChange, labels, presets) and says settings-tags may adopt it later. Validation copy for missing / reversed dates.
- [ ] Filters: categories, tags, merchants. Decide single vs multi select. If multi: specify a `multiple` option on the existing `combobox` (not a new dropdown). Rule: OR within one filter, AND across filters. Selected values shown as removable chips. URL hash keeps the selection (`#report?from=..&to=..&cat=..&tag=..&merchant=..`).
- [ ] Content, each with source formula and empty state: KPI cards (total spent, transaction count, average per day, top category, top merchant, biggest transaction — pick what is useful); trend chart (bucket by day when the range is <= 62 days, else by month — or justify another rule) with a table twin; breakdown by category, by tag (overlap note), by merchant using the 301 ranked-list component; top merchants; biggest transactions list using the existing shared transaction row (`web/tx-row.js`).
- [ ] Names the one new chart component if needed (e.g. a bar chart in a shared `web/chart.js` built from the existing `fit`/`grid`/`switchable`), with its options. No chart copy per screen.
- [ ] Data rules stated: same rows as `v_spending` (spend_amount <> 0, category type expense or installment; pending foreign rows left out; hidden rows already out); USD mode converts each row by its own month's rate and lists months with no rate as left out.
- [ ] Nav entry: where "Report" goes (tab or nav item), icon, EN + AR label.
- [ ] Task file `Status`/`Result` updated; one WORKLOG entry.

## Out of scope
- Code in `web/`. Schema, migrations. Export/CSV, saved reports, comparisons between two ranges.

## Result
Design and prototype done: `docs/design/report/DESIGN.md` + `prototype.html`. Not approved yet; 309-313 must not start until the user approves (record date in DESIGN.md).
Decisions: multi-select filters (OR within, AND across); `combobox` `multiple` option with chips; shared `dateRange`; bar chart in `web/chart.js`; day buckets up to 62 days else month; 4 KPIs; Report is the last main tab.
Open: see section 11 of DESIGN.md. Drill-down needs Transactions to accept `from`/`to`.
