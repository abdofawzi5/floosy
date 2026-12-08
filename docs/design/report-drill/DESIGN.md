# Report charts, Overview drill-downs, Load more (task 450)

**Approved:** not yet. Waiting for the owner. Items marked **[CONFIRM]** are open decisions where the designer chose a default (the planner's recommendation unless noted). Reply "approved" or list what to change.

Prototype: `prototype.html` (open in a browser; tokens from `assets/design-tokens.css`, no new tokens). Switchers: Screen (Overview, Report range, Report one day, Transactions stub), Language (EN, AR RTL), Theme (light, dark), Width (mobile 390, desktop). All data is made up. Today in the prototype is 18 Nov 2026.

Try: Overview > "This month so far": hover or arrow to a bar, Enter or click opens the Report for that day. On mobile, a tap selects and shows a button; a second tap on that button opens. "View as table": click a row. "Last 6 months": same. "Where it went" and "Spending by tag": Load more. Report (range): both new chart cards.

## 1. Report: spend per category and per tag (item 1) [CONFIRM]
- Two new cards, each a `ChartCard` + `BarChart`: **Spending by category** and **Spending by tag**. Table view lists Name, Amount, Transactions.
- **Rows:** the same fold as the rank cards (top 5 + "Other"), so chart and rank card never disagree. Why: more than 6 bars on a 390px phone cannot be read or tapped. The full list is in the rank cards below and in the table view (table is the same top 5 + Other; a long table adds nothing the rank card does not show).
- **Bar label (tick):** the share, `32%`, with the name shortened to 6 characters plus an ellipsis in `tickSub` (the existing second tick line). The readout line and the aria label carry the full name and amount. Why: long Arabic names do not fit under a 40px bar; percent is short and sorted order is already largest first (Other is always last, even when it is the tallest bar).
- **Placement:** right after the trend chart, before the rank cards. Desktop: the two charts side by side; mobile: stacked. The rank cards stay unchanged (they carry tiles and counts and are the row-level drill).
- **Bar click:** yes, same target as the rank row (`#transactions?category=<id>&from&to`, `#transactions?tag=<id>&from&to`). "Other" is not clickable (it is several things), as in RankList today.
- Currency, filters and USD rules: same rows as the rest of the Report. A tag chart carries the existing overlap note (a purchase with two tags counts under both).

## 2. Single-day Report [CONFIRM]
- When `from == to`, `ReportBiggest` becomes **"Transactions on 17 Nov"** with a count line ("6 transactions"): every row of that day in the current filters, **all kinds** (purchases, refunds, transfers, declined), **newest first**, same `TxRow` look. Non-spend rows (transfer, refund) are muted and carry their chip, as the Biggest list does today. Rows open the existing transaction dialog.
- Card action: "See the month in Transactions" (`#transactions?month=YYYY-MM`). The Transactions page has no day filter (out of scope).
- Empty day: the existing page empty state.
- **Trend chart is hidden for a single day** (one bar says nothing); a muted line is not shown in the app, the prototype only marks it. KPIs, the two new charts and rank cards stay.
- `reportCalc.biggest()` stays as is for longer ranges; the executor adds a day list (new function, not a flag on `biggest`).

## 3. Overview "This month so far" (item 2) [CONFIRM]
- **One bar per day = that day's total** (not the running sum). Value axis 0 to a nice max. Days after today draw no bar (the tick remains so the month length is visible).
- **Forecast:** no forecast bars. The month-end forecast stays as text in the subtitle (`paceSub`, "on pace for about ...") and as a **"Forecast (end of month)" row** in the table, which is not clickable.
- **Clickable days:** only days with spend > 0 and day <= today. Zero days and future days: not actionable, `aria-disabled`, readout says "No spending that day". Target `#report?from=D&to=D` (same day twice).
- Table view: columns Day, Spent that day, Total so far. Day rows with spend are clickable; zero rows and the Forecast row are not.
- Subtitle and card header unchanged otherwise.

## 4. Overview "Last 6 months" (item 3)
- Clicking a bar or table row opens `#transactions?month=YYYY-MM`. Months with no spend are not clickable.
- Note for the build: Transactions lists every kind in the month (transfers, refunds), so its count can look larger than the bar's spend. This is how the existing month links already behave.
- Hint: "Select a month to see its transactions".

## 5. Overview "Where it went" and "Spending by tag" (items 4, 5) [CONFIRM]
- No "top 5 + Other" fold on these two cards. Rows come sorted highest spend first (already true). **First page 5 rows, then a full-width "Load more (N left)" button under the list, +5 per click.** The button disappears when all rows show.
- Why 5 and +5: 5 is what the card shows today, so the card does not grow on first paint; +5 keeps each click to about one phone screen.
- The card's header action ("All categories" on Where it went) **stays**: it is a link to the month's transactions, not a pager. Tag card has none.
- Below the list a polite status line: "Showing 10 of 14". After a click, **focus moves to the first newly added row** so keyboard and screen-reader users continue where they were.
- Paging resets when the month changes (new `rows`).
- Report rank cards keep `top` + `makeOther` (unchanged). ShareCard unchanged.

## 6. Shared component changes (extend, never fork)
No screen text or logic in these. Callers pass all strings and callbacks.

### BarChart (`web/src/components/BarChart.tsx`)
New optional props. Without `onSelect` nothing changes (still `role="img"`).
| Prop | Type | Meaning |
|---|---|---|
| `onSelect?` | `(key: string) => void` | Makes the chart interactive. Called by click, Enter or Space. |
| `BarPoint.selectable?` | `boolean` (default true when `onSelect` set) | False for zero/future bars: no action, `aria-disabled`. |
| `BarPoint.ariaLabel?` | `string` | Full per-bar text, e.g. "17 Nov: EGP 1,380. See transactions on 17 Nov". |
| `BarPoint.actionLabel?` | `string` | Text of the touch "open" button in the readout. |
Behaviour when `onSelect` is set:
- Container becomes `role="listbox"` (still one tab stop), bars are hidden `role="option"` elements, `aria-activedescendant` follows the selected bar, `aria-selected` marks it. Arrow keys, Home, End unchanged. **Enter or Space activates** the selected bar if selectable.
- **Mouse:** hover selects (readout, as today); click activates. Hover alone never navigates.
- **Touch:** a tap only selects and shows an `actionLabel` button (44px) in the readout; the button activates. Why: bars are about 10px wide on a phone, a one-tap navigation would misfire.
- `help` text becomes the call to action ("Select a day to see its transactions"). Cursor `pointer` over selectable bars; focus ring on the container as today.

### DataTable (`web/src/components/DataTable.tsx`)
| Prop | Type | Meaning |
|---|---|---|
| `onRowClick?` | `(rowIndex: number) => void` | Makes rows act. |
| `rowLabel?` | `(rowIndex: number) => string` | aria-label of the row action ("Open transactions on 17 Nov"). |
| `rowDisabled?` | `(rowIndex: number) => boolean` | Row shown but not actionable (no button, no hover). |
- Keeps real table semantics: the **first cell holds a real `<button>`** stretched over the whole row (`::after` inset 0), so the whole row is the click target on desktop and in the compact card list (below 900px), Tab reaches it, Enter and Space activate, the row gets a 3px focus ring (`:has(:focus-visible)`), hover tint. Min row height 44px. No `role="button"` on `<tr>`.

### RankList (`web/src/components/RankList.tsx`)
| Prop | Type | Meaning |
|---|---|---|
| `page?` | `{ size: number; step: number; moreLabel: (left: number) => string; statusLabel: (shown: number, total: number) => string }` | Opt in to paging. Mutually exclusive with `top`+`makeOther` (paging wins; `makeOther` is not called). |
Callers without `page` render exactly as today. The button is a full-width 44px outlined button below the list; `statusLabel` goes in a `role="status"` line; internal count resets when `rows` length changes; focus goes to the first new row.

### ReportBiggest (feature component, not shared)
Gets a `day` mode driven by `from == to` (title, count, all rows, newest first). No new shared component.

## 7. Strings (EN / AR) [CONFIRM wording]
| Key | EN | AR |
|---|---|---|
| Report category chart | Spending by category | الإنفاق حسب الفئة |
| Report tag chart | Spending by tag | الإنفاق حسب الوسم |
| Chart aria (category/tag) | Spend per category / Spend per tag | الإنفاق لكل فئة / لكل وسم |
| Bar hint, Report charts | Select a bar to read it. Select a category in the list below to open its transactions. | اختر عمودًا لقراءته. اختر فئة من القائمة أدناه لفتح معاملاتها. |
| Table heads | Name, Amount, Transactions | الاسم، المبلغ، المعاملات |
| Pace hint | Select a day to see its transactions | اختر يومًا لعرض معاملاته |
| Pace per-day aria | {day}: {amount}. See transactions on {day} | {day}: {amount}. عرض معاملات {day} |
| Touch action | See transactions on {day} | عرض معاملات {day} |
| Zero day readout | No spending that day | لا إنفاق في هذا اليوم |
| Pace table heads | Day, Spent that day, Total so far | اليوم، المصروف في اليوم، الإجمالي حتى الآن |
| Forecast row | Forecast (end of month) | التوقع (نهاية الشهر) |
| 6 months hint / action | Select a month to see its transactions / See {month} transactions | اختر شهرًا لعرض معاملاته / عرض معاملات {month} |
| Load more | Load more ({n} left) | عرض المزيد (متبقي {n}) |
| Load status | Showing {a} of {b} | يظهر {a} من {b} |
| Day card title | Transactions on {day} | المعاملات في {day} |
| Day card count | {n} transactions | {n} معاملات |
| Day card action | See the month in Transactions | عرض الشهر في المعاملات |
| Overlap note (existing) | A purchase with two tags counts under both. | العملية ذات وسمين تُحسب تحت كليهما. |
Arabic digits: Western digits as everywhere else in the app.

## 8. Accessibility
- **Keyboard path for every click:** chart = Tab to chart, arrows/Home/End pick, Enter/Space opens. Table = Tab to the row's button, Enter/Space. Rank rows = already buttons. Load more = button; focus lands on first new row.
- Touch targets 44px: table rows, rank rows, readout action button, Load more.
- Focus always visible (3px primary ring; table rows ring the whole row).
- Aria: per-bar labels say the action ("... See transactions on 17 Nov"); disabled bars are `aria-disabled`; readout and Load more status are `aria-live="polite"`; the table twin carries a caption.
- Not by colour alone: disabled/zero bars simply have no bar and say so in text. Hover is never the only way (table view and keyboard exist).
- RTL: bar order mirrors (day 1 at the inline start), arrow keys flip, amounts bidi-isolated mono, Arabic line-height 1.8.
- Reduced motion: no animation anywhere.

## 9. Open decisions [CONFIRM] (summary)
1. Report charts: top 5 + Other (not all rows), tick = % + short name, placed between trend and rank cards, bar click drills.
2. Single day: Biggest list becomes "Transactions on <day>", all kinds, newest first; trend chart hidden for one day.
3. Pace: daily bars, no forecast bars (text and table row only), only past days with spend are clickable.
4. Touch needs two steps (tap, then a button); mouse and keyboard act in one.
5. Load more: 5 first, +5 per click, header action stays, "Other" row removed on these two cards.
6. Day card action goes to the month in Transactions (no day filter there).

## 10. Build notes
Tasks 451 (shared options), 452 (Overview), 453 (Report) follow this document after approval. No schema change.

## Approval
- 2026-12-08: owner approved the prototype with all recommended defaults ([CONFIRM] items 1-6 accepted as written).
