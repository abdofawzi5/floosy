# 312 — Pure Report maths

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 302 (approved by user), 306
- **Can run in parallel with:** 307, 308, 309, 310, 311

## Goal
One pure calc file for the Report: filter rows by Cairo day range and selections, then compute every figure the 302 design shows. No DOM, no api.js.

## Context (read only these)
- docs/design/report/DESIGN.md (content + data rules)
- web/screens/breakdown-calc.js (`breakdown`, `isSpending`), web/screens/overview-calc.js (`dayTotals` uses a Cairo day number; copy the Intl approach, not the function), web/screens/tag-range-calc.js (`days`), web/screens/chart-trend-calc.js (style)

## Files touched
web/screens/report-calc.js (new), web/tests/report-calc.test.mjs (new)

## Acceptance criteria
- [ ] `select(rows, { from, to, cats, tags, merchants }, categoriesById)`: keeps spending rows (`isSpending`) whose Cairo calendar day is within [from, to] inclusive; OR within one filter, AND across filters; an empty filter means "all". Tag match uses `tag_ids`.
- [ ] `summary(rows, { from, to, today })` returns the design's KPIs (total, count excluding refunds, average per day over days in range clipped to today, top category, top merchant, biggest transaction) in EGP; nulls when empty.
- [ ] `trend(rows, from, to)`: buckets per day when the range is <= 62 days (or the design's rule), else per month; every bucket in the range present (zeros included); sums equal the total.
- [ ] Breakdowns by category, tag, merchant via `breakdown`; biggest transactions = top N by spend_amount.
- [ ] USD mode helper: converts each row by its own month's rate (`rateOf(month)`); rows in months with no rate are left out and their months listed.
- [ ] Tests with made-up rows: range edges at Cairo midnight (a UTC timestamp that is the next day in Cairo), AND/OR filters, trend switch at 62/63 days, empty selection, USD missing rate.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Data loading and rendering (313).

## Result
Files: web/screens/report-calc.js, web/tests/report-calc.test.mjs.
API: select(rows,{from,to,cats,tags,merchants},categoriesById); summary(rows,{from,to,today}) -> {total,count,days,perDay,perTxn}; trend(rows,from,to) -> {unit,buckets:[{key,value,count}]}; byCategory/byTag(rows,n=5) (+Other row {id:'other',isOther}); byMerchant(rows,n=8); biggest(rows,n=5); toUsd(rows,rateOf) -> {rows,missing:[{month,count}]}; cairoDayOf; MAX_DAY_BUCKETS=62.
Per approved design, summary has no top category/merchant/biggest (dropped as duplicates; byCategory/byMerchant/biggest cover them).
Tests: 7 new pass. Full suite has failures from combobox.js `done?.addEventListener` (task 310 in progress), not this task.
