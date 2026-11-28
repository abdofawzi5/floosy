# 030 — Web: Overview charts 3 and 4 (by category with budgets, share donut)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 028
- **Can run in parallel with:** 029, 031, 032, 033, 034, 035, 036

## Goal
The ranked category bars (with budgets) and the donut with its legend, as designed, from the `data` object of 028.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Overview (budget rules), Charts on Overview (014) items 3, 4, Empty, Colour
- `docs/design/dashboard/prototype.html` (category bars and donut code) and `prototype.css`
- Task 028 → Data contract
- `web/data.js`, `web/ui.js`, `web/format.js`

## Files
- `web/screens/overview-charts-category.js`
- `summary` rows are `v_monthly_summary` (`spent_egp`, `foreign_net_egp` = foreign charges minus refunds, renamed in 049; `tx_count`).
- `web/screens/chart-category-calc.js` (pure): `ranked(summary, categories)`, `budgetState(spent, budget)` (`of`, `over by`, `none`), `donutSlices(items)` (under 3% → "Other", at most 7 named plus "Other", fewer than 3 → list only), percents via `largestRemainder`.

## Acceptance criteria
- [ ] The bars sum to the hero; the donut percents sum to 100 and the amounts sum to the hero.
- [ ] Each bar row and each legend row is a button that opens `#transactions?category=<id>&month=<month>`.
- [ ] Budget tick and chip as designed ("Over budget by", "No budget set"); over budget never relies on colour alone. In USD mode the budgets convert with the month's rate.
- [ ] Disabled categories show a "Disabled" chip; Uncategorised and "Other" use the two greys; the donut's SVG `aria-label` lists every slice.
- [ ] RTL mirrors, light/dark, 375 and 1280, empty states.
- [ ] Only the two files above changed.

## Out of scope
- Spend by tag (not designed).

## Result
<!-- Filled by the agent when done. -->
