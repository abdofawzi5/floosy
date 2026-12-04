# 301 — Design: Overview KPI row and "Spending by tag" card

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** design done, awaiting user approval
- **Depends on:** none
- **Can run in parallel with:** none (302 reuses what this design defines)

## Goal
Design two additions to Overview: (1) a row of KPI cards at the top, (2) a "Spending by tag" card that looks and behaves like the existing "Where the money went" (by category) card. Output in `docs/design/overview-kpis/`. The user approves before any build task starts.

## Context (read only these)
- web/screens/overview.js (`view()`: hero, needs card, `whereCard`, `paceChart`, "More detail")
- web/screens/overview-charts-category.js (`whereCard`, `prep`) and web/screens/chart-category-calc.js (`ranked`)
- web/screens/overview-calc.js (`totals()` = fields of `v_monthly_totals`)
- web/ui.js exports (`card`, `meter`, `chipOf`, `moneyNode`, `listRow`)
- docs/design/dashboard/DESIGN.md sections "Charts on Overview (014)" (note: it said "Not done: spend by tag on Overview" because tag totals overlap) and docs/design/redesign/DESIGN.md "Component inventory"
- Data facts (checked by planner): `v_monthly_totals` has spent_egp, salary_egp, transfers_in_egp, subscriptions_egp, installments_egp, tx_count, card/foreign/cash/refunds. `v_monthly_summary` gives per-category spent. Tags are only on `v_transactions.tag_ids` (text[]: hand-added + category + date-range + account tags). `v_spending` does NOT have tag_ids (its columns were fixed in migration 004). No schema change is planned.

## Acceptance criteria
- [ ] `docs/design/overview-kpis/DESIGN.md` exists, plus a clickable prototype (HTML) in the same folder, light + dark, EN + AR (RTL), mobile + desktop.
- [ ] KPI row: picks 4 to 6 KPIs, each computed only from data listed above. For each KPI: label (EN + AR), formula, source column, empty/zero state, USD display mode behaviour. Candidates: spent (with vs-last-month chip), salary, left after spending, transaction count, average per day (spent / days so far, or days in month when closed), top category, subscriptions + installments. A number already in the hero is not shown twice: the design says what moves out of the hero, or drops that KPI.
- [ ] KPI card is ONE shared component (name it, list its options: label, value node, optional chip, optional hint, optional link). No screen-specific logic inside it.
- [ ] Tag card: reuses the category ranked-bars look (top 5 + "Other", one shared scale, icon/colour, amount, drill-down to `#transactions?tag=<id>&month=<m>`). Design names the shared ranked-list component and its options (rows, label, colour, caption, budget tick optional, drill callback, title, action) so categories and tags use the same component. No forked copy.
- [ ] Tag overlap handled in text: a purchase with two tags counts under both, so the tag card states that its rows do not add up to the total. Says whether "No tag" is shown (recommend: not shown) and where disabled tags go.
- [ ] Empty states for both (no tags used this month; no data).
- [ ] Placement on the Overview grid stated for desktop and mobile.
- [ ] Task file `Status`/`Result` updated; one WORKLOG entry.

## Out of scope
- Any code in `web/`. Schema, migrations, RLS. The Report page (task 302).

## Result
DESIGN.md and prototype.html written in docs/design/overview-kpis/. KPIs: Salary, Average per day, Transactions, Subscriptions and instalments. Shared components: kpiCard, rankList (whereCard moves onto it). Not approved yet; the user must approve before 303 onwards.
