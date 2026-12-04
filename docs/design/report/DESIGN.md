# Report page (task 302)

**Approved:** yes, by the user on 2026-12-04, as designed: multi-select filters (OR within, AND across), Report is the last main tab, four KPI cards. Drill-downs into Transactions keep the existing `month` param (they land on the month of `from`); Transactions accepting `from`/`to` and filter lists is a follow-up, not in this build.

Prototype: `prototype.html` (open in a browser). Switchers: State (Normal, Year, Filtered, No tags, No data, Bad dates, USD rate missing, Loading, Error), Language (EN, AR RTL), Theme, Width (mobile, desktop), Currency (EGP, USD at made-up monthly rates). Range presets, date inputs, the three filters, "View as table", and the chart hover readout all work on made-up data. Deep link: `prototype.html#state=long&lang=ar&theme=dark&w=mobile`. Clicks on drill-downs show a toast with the target hash. Tokens come from `assets/design-tokens.css` (no new tokens). The prototype opens on "Last month" so there is a full month of data; in the app the default range is **This month**.

## 1. Decisions in one place
- **Filters are multi-select** (categories, tags, merchants). Task 310 adds a `multiple` option to the existing `combobox`.
- Rule: **OR inside one filter, AND across filters.** Said on the page in one muted line.
- Bucket rule: **by day when the range is 62 days or fewer, else by month.** Same rule the task proposed; 62 keeps two full months of daily bars readable.
- Four KPI cards, three breakdown cards, one trend chart, one biggest-transactions list.
- New shared components: `dateRange` (309), `combobox` `multiple` (310), `barChart` in `web/chart.js` (311). Reused: `kpiCard`, `rankList`, `segmented`, `card`, `txRow`.
- Placement: nav item "Report" (see section 8).

## 2. Page layout
Desktop (6 columns): filter card (full), notices, KPI row (4 equal), trend chart (full), **Spending by category (2), Spending by tag (2), Top merchants (2)**, Biggest transactions (full). Mobile: one column, same order, KPIs 2x2. Filters are not sticky; the page is short enough and a sticky card would eat a phone screen.

## 3. Shared component: `dateRange`
One component, in `web/ui.js` (or a file it re-exports). **Settings > Tags (`settings-tags.js`, From/To native inputs) may adopt it later; not part of this work.** Caller passes everything; the component holds no date maths beyond validation and no text of its own.

| Option | Type | Notes |
|---|---|---|
| `from`, `to` | `YYYY-MM-DD` strings (Cairo calendar days, both inclusive) | May be `''` while the user is editing. |
| `onChange` | `({from, to}) => void` | Called **only when the pair is valid**. An invalid pair keeps the last valid range in the caller; the component shows the error. |
| `presets` | `[{ value, label, range: () => ({from, to}) }]` | Caller builds them from the Cairo "today", so the component has no clock. Shown with the existing `segmented`; no preset is pressed when the dates are custom. |
| `labels` | `{ from, to, incl, missingFrom, missingTo, reversed, presets, showing }` | All translated by the caller. |
| `summary` | string, optional | e.g. "1 Nov to 30 Nov 2026 · 30 days". |

Fields are native `<input type="date">` (platform picker, keyboard and screen-reader support for free, 44px high). Presets: **This month** (1st to today), **Last month** (1st to last day), **Last 3 months** (1st of the month two back to today), **This year** (1 Jan to today). Choosing a preset sets both fields.

**Validation copy (EN / AR)**
| Case | Copy |
|---|---|
| From empty | "Choose a start date." / "اختر تاريخ البداية." |
| To empty | "Choose an end date." / "اختر تاريخ النهاية." |
| To before from | "The end date is before the start date. Swap them or pick another date." / "تاريخ النهاية قبل تاريخ البداية. بدّلهما أو اختر تاريخًا آخر." |

The message sits under the fields (`aria-live="polite"`, warning icon plus text, not colour alone). The offending field has `aria-invalid="true"` and `aria-describedby`. While the dates are invalid the results stay on the last valid range and one line says so ("Showing the last valid range: 1 Nov to 30 Nov 2026."). A `to` in the future is allowed (nothing there yet); the average-per-day KPI then counts days up to today and says "so far". A bad `from`/`to` in the URL falls back to This month.

## 4. Filters
Three comboboxes in a row (stacked on mobile): Categories, Tags, Merchants. Empty selection = no filter ("All categories"). "Clear filters" (ghost button in the card header) shows only when a filter is set.

### `combobox` `multiple` option (spec for task 310)
Not a new dropdown. The existing `combobox` gets:
| Option | Notes |
|---|---|
| `multiple: true` | `value` is an array of option values; `onChange(values[])`. Everything else (options, search, logos, colours, popover on desktop, bottom sheet under 900px) is unchanged. |
| `placeholder` | Trigger text when nothing is selected ("All categories"). One selected: its label. Several: `countLabel(n)` ("3 selected"). |
| `countLabel`, `removeLabel(label)`, `clearLabel`, `doneLabel` | Strings passed in; the component has none of its own for this mode. |
| Panel | Panel **stays open** after each pick. Option rows are 44px, with a check; `role="listbox"` + `aria-multiselectable="true"`, `aria-selected` per option (the prototype uses checkboxes to approximate this). Search always visible when the list is longer than `searchMin`. Footer: "Clear" (disabled when empty) and "Done" (closes). Esc closes and returns focus to the trigger. |
| Chips | Selected values show as **removable chips under the trigger**, owned by the component (the same markup every time). Chip is 36px tall; its remove button has a 44px hit area, `aria-label` "Remove Groceries". Removing returns focus to the trigger. |

The prototype shows mobile as a bottom sheet and desktop as a popover.

### URL hash
`#report?from=2026-11-01&to=2026-11-30&cat=groc,eat&tag=family&merchant=carrefour`. Ids are comma-separated; absent = none. The screen writes the hash on every change (`replaceState`, as the other screens do) and reads it on open. Unknown ids are dropped.

### Filter semantics
- Category: row's `category_id` in the selection.
- Tag: row's `tag_ids` shares **any** id with the selection (a purchase with two tags matches if either is selected).
- Merchant: row's `merchant_id` in the selection.
- Across filters all three must hold. With a category filter set, "Spending by category" shows only those categories (the page always describes the filtered rows). No "No tag" option (tag overlap is already confusing; the transactions screen has it).

## 5. Content

All figures come from the **same row set** (section 7). `days` = days from `from` to `min(to, today)`, inclusive.

### KPI cards (`kpiCard` from 301)
| Label EN / AR | Value | Hint | Link | Empty |
|---|---|---|---|---|
| Total spent / إجمالي المصروف | sum of `spend_amount` | "Over 30 days" | `#transactions?from&to&...filters` | (whole page shows the empty state) |
| Transactions / المعاملات | count of non-refund rows | "Purchases and fees in this range" | same | |
| Average per day / المتوسط اليومي | total / `days` | "Over 30 days" or "so far" | none | "—" when `days` is 0 |
| Average per transaction / متوسط المعاملة | total / count | "Total divided by count" | none | "—" |

**Dropped as duplicates:** top category and top merchant (the breakdown cards right below show them first, with more detail); biggest transaction (the list at the bottom). No chip: comparing two ranges is out of scope.

### Trend chart (`barChart`, in a `card` with the "View as table" toggle)
- Bars per **day** (range <= 62 days) or per **month** (more). Title: "Spending per day" or "Spending per month". Month buckets at the edges are partial; the table says so ("Dec 2026 (1-4 Dec)").
- Y axis: `niceMax` with four gridlines, short labels (1.2k). Zero or negative day (refund day): no bar; the table shows the real number. Bar colour: primary, one colour.
- X labels thinned so they are at least 46px apart; day mode adds the month name under the first day and each 1st.
- Hover or touch shows a readout above the chart ("Thu 12 Nov · EGP 640.00"). The chart is one `role="img"` whose label states the range and the highest bucket. **Every value is available as the table twin** (Period, Spent, Transactions; real `<table>` with row headers), toggled by the same "View as table" / "View as chart" button as the Overview charts (`aria-pressed`).
- RTL: the chart keeps left-to-right time (digits and axes are numbers); the table and everything else flip.
- Empty: the page-level empty state below. Source: the filtered rows grouped by Cairo day or month.

### Breakdown cards (`rankList` from 301, wrapped in `card`)
| Card | Rows | Tile | Caption | Click | Extra |
|---|---|---|---|---|---|
| Spending by category | top 5 + Other, by `spend_amount` | category icon in its colour | "9 transactions" | `#transactions?category=<id>&from&to` | no budget tick (a budget is monthly; not shown for a range) |
| Spending by tag | top 5 + Other | `tag` icon in the tag colour | "7 transactions" | `#transactions?tag=<id>&from&to` | overlap note (same text as Overview): a purchase with two tags counts under both; no-tag spending not listed |
| Top merchants (also the merchant breakdown) | top 8, no "Other" row | initial letter tile (the real build uses `avatar`) | "9 transactions" | `#transactions?merchant=<id>&from&to` | note: "Spending with no merchant, such as cash, is not listed." |

"Top merchants" and "breakdown by merchant" are the same data, so there is one card, not two.
Empty (per card, when rows exist but the card has none): tags "No tags used in this range" with action "Manage tags"; merchants "No merchants in this range". Category is never empty when rows exist.

### Biggest transactions
Top 5 rows by `spend_amount` (refunds excluded), using the existing `txRow` with `showDate: true`. Clicking a row opens the same transaction dialog as the Transactions screen. Card action: ghost link "See all in Transactions" (`#transactions?from&to&...filters`).

### Page empty state
No rows in the range (or filters match nothing): filters stay, KPIs, chart and lists are replaced by one card: "No spending in this range" / "Try a wider range or fewer filters." plus "Clear filters" when any filter is set. USD notice still shows if it applies.

### Loading and error
Loading: filter card stays, 4 skeleton KPI cards, one chart skeleton, three skeleton lists, each `role="status"` "Loading". Error: existing `stateError` block ("Could not load the report", "Try again"), filters stay.

## 6. Shared component: `barChart` (`web/chart.js`, task 311)
One new file. It takes `fit`, `grid`, `switchable` and `niceMax` out of `overview-charts-trend.js` / `chart-trend-calc.js` so the Overview charts and the Report call the same code; the Overview files then import them (no copy).
| Option | Notes |
|---|---|
| `points` | `[{ key, value, label (full, for readout/table), tick (x label), tickSub? (second line), count? }]` |
| `format` | `(value) => string` (money text; supplied by the caller) |
| `ariaLabel` | summary string, including the highest bucket |
| `table` | `{ caption, columns, rows }` for the twin, or built from `points` by default |
| `labels` | "View as table" / "View as chart" and the readout strings |
Returns the chart card body; the screen wraps it in `card`. No data fetching, no screen text.

## 7. Data rules
- **Same rows as `v_spending`**: `spend_amount <> 0`, category type `expense` or `installment`, pending foreign-currency rows left out, hidden rows already out (the views drop them). Because `v_spending` has no `tag_ids`, the screen reads `v_transactions` for the range (`occurred_at` from 00:00 of `from` to 00:00 after `to`, Cairo time; page through all rows) and applies the `v_spending` conditions in one pure calc function. **Check for the tester:** with no filters, the total equals the sum of `v_spending` for the same dates.
- Refunds net off through the negative `spend_amount`; they are not counted as transactions and are not in the biggest list.
- **USD mode:** each row is converted by **its own month's rate**, then summed. Months with no rate are listed in one notice at the top ("No USD rate for March 2026. 12 transactions from March 2026 are left out of every figure on this page. Switch to EGP to include them.") and their rows are left out of every card, the chart and the lists. (The Overview full-page warning is for one month; here several months can differ, so a partial result with a notice is more useful.)
- Counts are never converted. The estimated-rate notice from Overview is not repeated.

## 8. Navigation
Add **Report** to `NAV` and `TABS` in `web/app.js`, after Accounts (end of the main group, before Check-in and Settings), so existing tab positions do not move. Icon: `chart` (bars; the executor adds a Lucide-style `report` icon to `dom.js` if none exists). EN "Report", AR "التقرير". On mobile it is the 7th scrollable tab (the bar already scrolls the current tab into view). Route name `report`, screen `web/screens/report.js`.

## 9. Accessibility and bidi
- Native date inputs, visible labels, errors tied with `aria-describedby`, announced politely; errors have an icon and text.
- Combobox rows and chip buttons are 44px targets; chips have text labels; keyboard: Tab to trigger, Enter/Space opens, arrows move, Space toggles, Esc closes.
- Chart has a text summary and a full table twin; hover is an extra, never the only way.
- Status never by colour alone. All text on tokens, same contrast as existing cards, light and dark checked in the prototype.
- RTL: logical properties; amounts bidi-isolated mono with Western digits; Arabic line-height 1.8; chart axis stays LTR.
- Reduced motion: no animation.

## 10. Build notes
- Tasks: 309 `dateRange`, 310 `combobox` `multiple`, 311 `barChart`, 312 pure calc (rows -> KPIs, buckets, top-N, filters, USD), 313 the screen and nav.
- **Dependency to handle in 313:** the Transactions screen has only a `month` param today. Drill-down links carry `from` and `to`; Transactions must accept them (a small change in `transactions.js`), otherwise links fall back to the month of `from`. Also its `category` param is single today, so Report links use one id per click (breakdown rows) and the KPI/"See all" links use the `cat`/`tag`/`merchant` lists only if Transactions accepts them. If not, those two links carry range only.
- No schema change.

## 11. Open questions
1. Multi-select with chips, and OR within / AND across, as designed?
2. "Report" as the last main tab (after Accounts)? Alternative: right after Transactions.
3. The four KPI cards enough, or add "Biggest transaction" as a fifth?
4. Should Transactions learn `from`/`to` (and list filters) so Report drill-downs land on exactly the same rows?
