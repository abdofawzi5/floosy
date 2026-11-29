# Floosy: bank fees card (task 151)

**Approval:** approved by delegation 2026-11-29 (owner waived review). Approved: this card design, the data decision below, and that FX costs are not shown.
Files: `prototype.html` (reuses `../dashboard/prototype.css`; open from disk). The dashed "PROTOTYPE" bar (state, language, theme switchers) is prototype-only; do not build it. Checked in the file for: 375 and 1280 widths (single column below 900px, two columns above), EN/AR with RTL (logical properties only), light/dark. No browser was available to the designer: a human click-through at 375/1280 is still advised.

## What the data supports (from task 150)
- Only 5 fee SMS exist, all CIB instalment admin fees. No stand-alone fee SMS, no HSBC fee SMS, no ATM or IPN fee, no FX markup.
- Foreign charges carry no EGP amount and no rate, so FX cost is **not computable**. The card says so.

## Data decision (for tasks 152-159)
1. **No new `fee` kind.** Banks send no fee-only SMS, so there is nothing to store as its own transaction.
2. **Migration 018 IS needed, but small and not a kind change:** add a nullable `fee_egp numeric(12,2)` (check `>= 0`) on `transactions`, and a `fees_egp` column on `v_monthly_totals` (sum of `fee_egp`). Task 153 keeps its number (018) but its content is the column, not a kind-check change. The "fee kind" wording in its title and in 154-156 should read "fee column". Tasks 153-156 are therefore **not dropped**.
3. **Spending totals:** the fee is stated inside the charge SMS (shape 1), so it is assumed to be already part of the charged amount and already in Spent. `fee_egp` is informational and is **not added again** to Spent (no double count). The card is a breakdown of what is already counted, labelled "Included in Spent". Task 152/153 must confirm on a made-up sample test that the charge amount is not changed by parsing the fee. If a later check shows the fee is billed on top, add it to the spending view then and change the chip.
4. **Parser (152):** read the fee amount from shape 1 into `fee_egp`. Parsing the 56 unmatched instalment SMS (shape 2) is optional stretch for 152; without it only 2 fees show. Type is always "Instalment admin fee" for now (a single hard-coded type in the card header text is not allowed: the type label comes from a map keyed by a `fee_type` the card receives; with one type today the card lists one row).
5. **Flag `fees`:** off means no UI and no extra query.

## The card (Overview, after the budget and category cards)
- Header: "Bank fees" + chip "Included in Spent".
- Top line: this month's total (mono, tabular, `EGP 45.00` / `45.00 ج.م`) and a gold chip with the fee count.
- Left/top: last 6 months, one row each (month, bar, amount). Current month bold with `aria-current`. Months with no fee show "–" and an empty bar. Bars are decoration (`aria-hidden`); the amount is the information.
- Right/below: "By type" rows (type name, count, total) and a 6-month total.
- Info notice (always shown): "Foreign-currency costs are not shown. Bank SMS for dollar charges give only the dollar amount, so the extra cost of converting is not visible."
- Reuse existing shared components only: card, chip, bar, notice, amount. No new control. Any month-bar row is the same component the category bars use, given a label, value and width as options.

## States
Normal; **No fees this month** (short text, FX notice stays); **Loading** ("Loading fees", `role=status`); **Error** (`role=alert`, "Try again" button). Flag off: nothing rendered.

## Accessibility
44px minimum targets; text and amounts only use token colours (same contrast rules as the dashboard design); bars not the only carrier of data; announces via roles above; native elements only.

## Out of scope / later
FX cost (would need the user to type the EGP amount from the statement); ATM, annual, late fees (no SMS exist).
