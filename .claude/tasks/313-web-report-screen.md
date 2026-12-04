# 313 — Report screen and nav entry

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 302 (approved), 303, 304, 309, 310 (or skipped), 311, 312
- **Can run in parallel with:** 314, 315, 316

## Goal
Build `web/screens/report.js` per the 302 design, composing only shared components, and add it to the app's navigation.

## Context (read only these)
- docs/design/report/DESIGN.md
- web/app.js (`NAV`, `TABS`, `SCREENS`, `T` nav labels), web/screens/overview.js `render()` (loading/error/empty pattern, `pageHeader`)
- web/ui.js (KPI card, date-range, `card`, `stateLoading`, `stateEmpty`, `stateError`), web/combobox.js, web/rank-list.js, web/chart.js, web/tx-row.js
- web/screens/report-calc.js, web/data.js (`load`, `tags`, `merchants`, `userCategories`, `categoryOptions`, `merchantName`, `monthRate`, `defaultCurrency`)
- web/screens/transactions.js line ~70 (`.range()` paging pattern)

## Files touched
web/screens/report.js (new), web/app.js

## Acceptance criteria
- [ ] Route `#report` registered in `SCREENS` and the nav per the design, EN + AR label; screens smoke test (`web/tests/screens-smoke.test.mjs`) picks it up and passes.
- [ ] Reads `v_transactions` (columns: id, occurred_at, month, kind, currency, amount, spend_amount, category_id, merchant_id, tag_ids, description) with `month` between the range's months and `neq('spend_amount', 0)`, paged with `.range()` in pages of 1000 until a short page (PostgREST caps rows). No migration, no new view, no RLS/grant change.
- [ ] Filtering and maths only through `report-calc.js`; no calc in the screen.
- [ ] Controls: shared date-range component, `combobox` (with `multiple` if 310 was built) for categories, tags, merchants; selection kept in the hash (`#report?from=..&to=..&cat=..&tag=..&merchant=..`) and restored on load. Default range per design.
- [ ] Content: KPI cards (shared KPI card), trend (shared bar chart), breakdowns (shared ranked-list), biggest transactions (shared `tx-row`). No forked copy of any control; any gap becomes an option on the shared component, noted in Result.
- [ ] States: loading, error with retry, empty selection. Stale responses ignored when the range changes fast (sequence guard like Overview `seq`).
- [ ] USD mode per design (per-row month rate; months with no rate listed).
- [ ] EN + AR texts in `T`; RTL OK.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Export, saved reports, comparisons. Schema changes.

## Result
- Files: web/screens/report.js (new), web/app.js (NAV, TABS, SCREENS, EN/AR label; Report is the last main tab), web/index.html (added `i-report` bars icon to the sprite; dom.js has no icon list).
- Uses only shared parts: dateRange + rangePresets, combobox multiple, kpiCard, barChart, rankList, txRow(showDate), card/notice/state*. All maths via report-calc (select, summary, trend, byCategory/byTag/byMerchant, biggest, toUsd). Read of v_transactions paged by 1000 with `.range()`, months gte/lte + neq spend_amount 0, seq guard. URL `#report?from&to&cat&tag&merchant` written with replaceState, restored on open (unknown ids dropped, bad dates -> This month).
- Drill-downs: Transactions has only `month` + single ids, so links carry month of `from`, plus a filter only when exactly one is picked; transactions.js untouched.
- Deviations: biggest-transactions rows show their EGP amount even in USD mode (txRow is EGP only); month buckets at the range edges are not marked partial in the table; no merchant logos in the merchant filter (load() never fetches logo_data); dateRange `summary` line omitted (it would go stale, no rebuild on change). Extra columns in the select: amount_egp, account_id, source, rate_pending (txRow needs them).
- Checked: `node --test web/tests/` 359 pass, 0 fail. A throwaway test with Nov 2026 data (EGP and USD, one category filter) rendered KPIs, chart, three cards and biggest list; removed after. Not checked in a browser.
- Follow-up: txRow got option `spent: { amount, currency }` (spending rows only); Report passes each row's toUsd-converted spend_amount, so Biggest transactions now shows USD in USD mode. Other callers unchanged. Test added in web/tests/shared-components.test.mjs. 360 pass.
- Fixes after review (318): (1) `loaded` flag in report.js, filter changes redraw only when rows match the range (test in screens-smoke); (2) rangeError/validDay moved to web/day-check.js, ui.js and report.js import it, tag-range-calc re-exports; (3) `.filters` grid in style.css (3 cols from 900px), unused `report-filters` class removed; (4) dateRange root gets aria-label from required labels.group, labels.invalid required, both passed in EN/AR; (5) combobox multiple throws if countLabel/removeLabel/clearLabel/doneLabel is missing (test added), report passes all four. Item 6 left as the known follow-up. 371 tests pass.
