# 313 — Report screen and nav entry

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** todo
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
