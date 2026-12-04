# Overview: KPI row and "Spending by tag" (task 301)

**Approved:** yes, by the user on 2026-12-04, as designed (KPI row below the hero, salary sentence removed from the hero, 4 cards).

Prototype: `prototype.html` (open in a browser). Switchers: State (Normal, No tags, No data, Closed month, Loading), Language (EN, AR RTL), Theme, Width (mobile, desktop), Currency (EGP, USD at a made-up 50). Deep link: `prototype.html#lang=ar&w=mobile&theme=dark`. All numbers are made up. Clicks on drill-downs show a toast with the target hash. Colours, fonts and radii come from `assets/design-tokens.css` and the existing Overview CSS (no new tokens).

## 1. KPI row

Four cards. Chosen from the candidate list, each computed only from `v_monthly_totals` (`totals(row)` in `overview-calc.js`) or `v_monthly_summary`.

| # | Label EN / AR | Value (formula, source) | Hint | Link | Zero / empty | USD mode |
|---|---|---|---|---|---|---|
| 1 | Salary / الراتب | `salary` = `salary_egp` | "Received in November" / "المستلم في نوفمبر" | `#transactions?kind=salary&month=<m>` | no salary: value "—", hint "No salary seen yet" / "لم يصل راتب بعد" | convert with month rate |
| 2 | Average per day / المتوسط اليومي | `spent / days`. Current month: `days` = today's day number (Cairo). Closed month: days in month. `spent` = `spent_egp` | "Over 14 days so far" / "على مدى 14 يومًا حتى الآن". Closed: "Over 30 days" | none | no spending: `0.00`, no hint | convert (the division is on the converted or EGP value, same result) |
| 3 | Transactions / المعاملات | `tx_count` (non-refund rows) | "Purchases and fees this month" / "مشتريات ورسوم هذا الشهر" | `#transactions?month=<m>` | zero: `0`, hint "None yet" / "لا شيء بعد" | a count, never converted |
| 4 | Subscriptions and instalments / الاشتراكات والأقساط | `subscriptions_egp + installments_egp` | "Subscriptions X · Instalments Y" (two amounts) | `#subscriptions` | zero: `0.00`, hint "None this month" / "لا شيء هذا الشهر" | convert; both hint amounts too |

Chip: card 4 only, "12% more than October" (`delta(fixed, prevFixed)`, same `delta()` and wording style as the hero chip). The chip is left out when there is no previous month or the change is 0. Up uses the warning-red `up` chip kind, the same as spending in the hero.

**Not chosen, and why**
- **Spent, vs-last-month chip, Left after spending:** already in the hero. Not repeated.
- **Top category:** the "Where it went" card right below shows it first, with more detail. Dropped as a duplicate.

**What moves out of the hero:** only the sentence "of EGP X salary". Salary now has its own KPI card. The hero keeps spent, the chip, "Left after spending" with its meter (the meter still uses salary), "On pace for X" and "Day N of M". No other number is in both places.

**Missing USD rate:** the existing full-page warning replaces Overview, so no KPI row is shown then. Estimated rate: the existing notice above the hero covers all figures. No per-card marker.

**States:** Loading (4 skeleton cards, `role=status` "Loading"), No data (spend 0, salary "—", count 0; the review card is hidden), Closed month (no pace sentence in the hero, average over the full month), Error (the whole Overview error state, unchanged).

### Shared component: `kpiCard`
One component in `web/ui.js`. A screen calls it and passes everything. It has no data fetching, no maths, no text of its own.

| Option | Type | Notes |
|---|---|---|
| `label` | string | Already translated. Muted, 14px, 500. |
| `value` | node | Usually `moneyNode(...)` or a plain count. 22px, 600 (24px desktop). |
| `chip` | node, optional | A `chipOf(...)`. |
| `hint` | string or node, optional | 12px muted. May hold `moneyNode`s. |
| `href` | string, optional | If set, the whole card is one `<a>` (min height 112px, so the target is above 44px); the accessible name is label + value + hint. If not, a `<div>`. |

Layout: a grid of 4 columns on desktop, 2x2 on mobile. The row is a plain `div` of `kpiCard`s; a thin `kpiRow` wrapper is not needed.

## 2. "Spending by tag" card

Looks and works like "Where it went": top 5 tags plus "Other", one shared scale, a coloured tile, name, amount, bar, caption. Each tag row is a button that opens `#transactions?tag=<id>&month=<m>`. "Other" is not a button (it holds many tags) and its caption lists them ("Includes Kids, Gifts"). Card action: a ghost link "All tags" to `#settings` (the tags list).

- **Tile:** the `tag` Lucide icon in the tag's palette colour (tags have no icon of their own). "Other": `dots` icon in the neutral "other" grey.
- **Caption:** "41 transactions" (count of that month's spending rows with the tag). Tags have no budget, so no tick.
- **Source:** `v_transactions` rows of the month, `spend_amount` summed per entry of `tag_ids` (so category, date-range and account tags count too). `v_spending` has no `tag_ids`. Same rule as the hero: `spend_amount`, so refunds net off and non-expenses are out. Only tags with a positive total are listed.
- **Overlap (stated in the card):** a note under the list, always visible when there are rows: "A purchase with two tags counts under both, so these rows do not add up to your total spending. Spending with no tag is not listed." (AR in the prototype.) The icon is decorative; the text is the signal.
- **"No tag" row:** not shown (it would look like a tag and confuse the overlap story). The note says so.
- **Disabled tags:** stay in the list (past spending is real) with the same "Disabled" chip as categories, and are read out in the row's accessible name.
- **Empty (no tag used this month):** title, "No tags used this month", help "Tag your purchases to see them grouped here.", ghost action "Manage tags" to `#settings`. Same empty block as the category card ("No spending by category yet"), which also shows when the month has no data.
- **Loading:** three skeleton rows. **Error:** the tags are an optional extra read; if it fails the card is left out and nothing else breaks (same `safe()` rule as the charts).
- **USD:** amounts convert like the category card.

### Shared component: `rankList`
One component. "Where it went" is changed to call it, and the tag card calls it too. No second copy. It replaces the row-building code in `whereCard`.

| Option | Type | Notes |
|---|---|---|
| `rows` | array | `{ id, label, tile (node), colour, amount, caption, captionIcon?, budget?, disabled?, isOther?, ariaLabel }`. Largest first; the caller does the top-5 plus "Other" cut (a small shared helper next to `ranked()`). |
| `rows[].label` | string | Already in the right language. |
| `rows[].colour` | string | CSS colour. Bar and tile use it. |
| `rows[].caption` | string or node | Muted 12px under the bar. |
| `rows[].budget` | number, optional | If set, a 2px tick on the shared scale. |
| `onDrill` | `(id) => void`, optional | Rows with `isOther` are not buttons. |
| `note` | string, optional | Muted line with an info icon under the list (the tag overlap text). |

It returns the list only. The screen wraps it in `card({ title, action }, ...)` so title and action are the card's existing options.

## 3. Placement on the Overview grid

Desktop (6 columns): notices, then hero (4) and Needs a look (2), then the **KPI row (full width, 4 equal cards)**, then **Where it went (3) and Spending by tag (3)**, then the pace chart (**now full width**, it was 2 of 6 next to the category card), then More detail (full). Mobile: one column in the same order, KPI cards 2x2. Alternative if the user wants the KPIs above the hero: say so; the hero is kept first because it answers the main question.

## 4. Accessibility and bidi
- All text uses tokens; contrast is the same as existing cards (hero chip fixed to the on-primary colour in dark and light).
- KPI links and category/tag rows are real `<a>`/`<button>` elements, 44px or more, visible focus, keyboard operable.
- RTL: logical properties only; the budget tick and bar fill start at the inline start; amounts are bidi-isolated mono with Western digits.
- Status is never colour alone: overspend has the warning icon and text, "Disabled" is a chip with text, the overlap note is text.
- Reduced motion: no animation is used in the new parts.

## 5. Build notes (for the executor)
- `kpiCard` and `rankList` go in `web/ui.js` (or a file it re-exports) with the existing `card`, `chipOf`, `moneyNode`. Update `whereCard` to use `rankList` in the same task, so there is one copy.
- Calcs stay pure, in `web/screens/`: KPI values from `totals()` plus an average-per-day helper; tag totals from `v_transactions` rows.
- No schema change.

## 6. Open questions
1. KPI row below the hero (as designed) or above it?
2. Is it right to take "of EGP X salary" out of the hero?
3. Four cards enough, or add "Cash spent" (`cash_spent_egp`) as a fifth?
