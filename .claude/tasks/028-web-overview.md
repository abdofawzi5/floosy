# 028 — Web: Overview (totals, notices, what counts, money moving, currency)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** built, unverified in browser
- **Depends on:** 026
- **Can run in parallel with:** 027, 031, 033, 034, 035
- **Supersedes:** 007 (with 029, 030)

## Goal
The Overview screen without the four charts: month picker, hero, salary, left after spending, notices, "What counts as an expense", "Money moving, not spent", and conversion to the default currency. It also sets up the chart mount points that 029 and 030 fill.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Overview, USD rules, Cash rules, Settings item 2 (conversion and missing rates), Charts intro paragraph (data contract)
- `docs/design/dashboard/prototype.html` (Overview markup)
- Tasks 015 and 017 → view columns
- `web/data.js`, `web/ui.js`, `web/format.js`, `web/api.js`

## Files
- `web/screens/overview.js`
- `web/screens/overview-calc.js` (pure; no DOM, no `api.js`): `totals(row)` (nulls → 0, no NaN), `delta(cur, prev)`, `forecast(spent, day, daysInMonth)`, `left(salary, spent)`, `convert(egp, rate)` (null rate → null), `rateNotice(monthRate)` → none / estimated / missing.
- Stubs `web/screens/overview-charts-trend.js` and `overview-charts-category.js`, each exporting `render(el, data)` that does nothing (029 and 030 fill them).

## Data contract for the charts (`data` passed to both renders)
`{ month, lang, currency, rate, months6: [{month, spent_egp, rate}], days: [{day, spent_egp}], summary: v_monthly_summary rows for the month, categories, today }`. `days` comes from one query on `v_spending` for the month (`occurred_at, spend_amount`), summed by Cairo day in `overview-calc.js`.

## Behaviour
- Months come from `v_monthly_totals`; default = the current Cairo month. A closed month says "Month closed" instead of the forecast.
- Hero = `spent_egp`; delta chip vs the previous month (neutral wording, no red for a rise); forecast bar "On pace for … day N of M".
- Salary = `salary_egp` only; Left = salary − spent (green when positive, red with a minus sign when negative).
- Notices: pending foreign charges (`foreign_pending_count`, and `foreign_pending` = jsonb `{currency: amount}`; show each currency's amount separately, never add them) with "Set rate" → `#transactions?show=pending&month=…`; Review count → `#review`; in USD mode, the estimated or missing rate notices from DESIGN.md with "Add rate" → `#settings`.
- What counts: `card_egp + foreign_egp (foreign_count charges) + cash_spent_egp − refunds_egp = spent_egp`. Label (048): the `foreign_egp` line reads "Dollar purchases" only when every foreign charge in the month is USD; otherwise "Foreign purchases, in EGP". Money moving: `cash_withdrawn_egp` next to `cash_spent_egp`, transfers in/out, card repayments. Flow totals include rated foreign rows (049); unrated ones are in `foreign_pending*`. Per category, `v_monthly_summary.foreign_net_egp` is foreign charges minus refunds (renamed in 049 so it is not confused with `v_monthly_totals.foreign_egp`, charges only).
- USD mode: every figure on this screen converts with the month's rate; the line "Shown in US dollars at X EGP per 1 USD (Month rate)" links to Settings. Stored amounts are never changed.
- Loading, empty ("No spending in November"), error with Try again.

## Acceptance criteria
- [ ] For one month, the hero, salary, What counts and Money moving figures equal a hand SQL query on `v_monthly_totals` (record pass/fail only, never the amounts).
- [ ] The What counts lines visibly add up to the hero; ATM money appears only under Money moving.
- [ ] USD mode with own rate, estimated rate and no rate each show the designed notice; a month with no rate falls back as designed.
- [ ] EN/AR, light/dark, 375 and 1280; month picker works with the keyboard.
- [ ] Only the four files above changed.

## Out of scope
- Drawing the charts (029, 030). Budget editing.

## Result
Files: web/screens/overview.js, overview-calc.js (pure, with selfCheck()), overview-charts-trend.js and overview-charts-category.js (stubs), plus one appended CSS rule (`/* ---- 028 overview ---- */`, h3 in notices).
Checks: `node --check` on all four files; `selfCheck()` passes.
Criteria (none verified against live data or in a browser):
- Figures equal v_monthly_totals: built from those columns; not compared. UNVERIFIED.
- What counts adds to hero; ATM only under Money moving: by construction. UNVERIFIED visually.
- USD own / estimated / missing: three branches coded (info, warn, warn card with Add rate and Switch to EGP). UNVERIFIED.
- EN/AR, light/dark, 375/1280, keyboard picker: uses shared monthPicker and existing CSS. UNVERIFIED.
- Only the four files: yes, plus the CSS append.
Chart mounts: two `div.full.grid.ov` slots (trend, category); each render(el, data) gets the contract from the task (`categories` = all categories rows; `rate` null in EGP mode).
Notes: v_spending query uses `.limit(5000)`; foreign label uses v_spending `currency` and pending keys. Month with `tx_count` 0 shows empty state even if salary exists. Review link `#review`; pending link `#transactions?show=pending&month=YYYY-MM` needs 031 to read those params.
Shared changes wanted: none.
