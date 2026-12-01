# 227 — Build: Steadier month-end forecast (smart-data pick 3)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (Overview calc and two callers, no migration)
- **Status:** done (tested 228, reviewed 229, verified 230; owner live check pending)
- **Depends on:** 224 (approved 2026-12-01)
- **Can run in parallel with:** 225 (different files). Not with 226 (both touch `web/screens/overview.js`).

## Goal
Replace the straight-line "On pace for" forecast with: spent + renewals and installments still to come + day-to-day pace × days left. Day-to-day pace leaves out subscriptions and installments. Before day 7 it uses last month's day-to-day pace. Add a "How is this worked out?" disclosure. No feature flag.

## Context (read only these)
- docs/design/smart-data/PROPOSAL.md: "Pick 3" section, the approval line, and "Validation results" C; prototype view "Overview" (open "How is this worked out?" on day 18 and day 4)
- docs/design/redesign/DESIGN.md "Overview" section
- web/screens/overview-calc.js (`forecast`), web/screens/overview.js (hero), web/screens/overview-charts-trend.js, web/screens/chart-trend-calc.js (`paceLine`), web/screens/sub-summary-calc.js (same renewal sources as the Subscriptions summary)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `overview-calc.js` exports two pure functions, with a self-check and tests on made-up data:
  - `steadyForecast({spent, fixed, day, daysInMonth, prev, toCome})` → `{value, rate, earlyPace, parts}`
  - `renewalsToCome(subs, links, today, monthEnd, rate)` → `{egp, pendingUsd, items}`
  Test cases: the PROPOSAL examples (day 18 → 22,426.67; day 4 → 20,160.00); day < 7 with no last month (falls back to this month's pace); a closed month and day 0 (no forecast); a USD renewal with no rate (left out and reported); a stopped subscription left out; a link's `next_renewal` overriding the detected date; forecast ≥ spent.
- [ ] `fixed` = this month's `subscriptions_egp` + `installments_egp` (`v_monthly_totals`). `toCome` adds max(0, last month's installments − this month's so far).
- [ ] The hero's "On pace for" and the pace chart's dashed forecast line end at the same value. The old straight-line `forecast()` is removed if nothing else calls it.
- [ ] The "How is this worked out?" disclosure (shared `disclosure` and `dataTable`) shows four rows (spent so far, still to come with the renewal names, day-to-day × days left, forecast), plus the caption lines. The early-pace line shows before day 7. A "plus USD … (no rate yet)" line shows when a USD renewal has no rate. All in EN and AR, amounts via `moneyNode`, keyboard reachable, chevron flips in RTL.
- [ ] USD view converts every figure in the table via the existing `convert()`.
- [ ] No migration, no feature flag, no new component.
- [ ] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Drawing renewal steps in the chart, picks 1 and 2, backlog items.

## Result
Files: web/screens/overview-calc.js (`steadyForecast`, `renewalsToCome`, `totals` gains `subs`/`inst`, old `forecast` removed, self-check), web/screens/overview.js (hero uses one forecast; "How is this worked out?" via local `more()` + `dataTable`; EN/AR strings; optional reads of `subscriptions` and `subscription_links`, failures leave renewals out), web/screens/chart-trend-calc.js (`paceLine(cum, dim, end)` optional end), web/screens/overview-charts-trend.js (dashed line ends at `data.forecast`; dead `fcEnd` removed), web/tests/forecast-calc.test.mjs (new), web/tests/overview-calc.test.mjs (old `forecast` test removed).
Checked: `node --test web/tests/` 174 pass; python unittest ran. Not checked in a browser (no visual run).
Notes: failing (declined) subscriptions still count as to come (only stopped is left out, as the summary's costs). Weekly renewals repeat inside the window. USD pending line shows raw USD. No style.css change needed. Not done: layout check of the disclosure inside the hero.
