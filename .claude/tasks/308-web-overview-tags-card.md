# 308 — Overview: "Spending by tag" card

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 304, 306, 307
- **Can run in parallel with:** 309, 310, 311, 312

## Goal
Add the tag card from the 301 design: per-tag spend for the selected month, drawn with the shared ranked-list component (304) and `breakdown` (306).

## Context (read only these)
- docs/design/overview-kpis/DESIGN.md (tag card)
- web/screens/overview.js (`draw()` reads, `view()` grid, `safe()`), web/screens/overview-charts-category.js (`whereCard` after 304)
- web/screens/breakdown-calc.js, web/rank-list.js (from 304), web/data.js (`tags()`, `tag()`, `name`, `palVar`)

## Files touched
web/screens/overview.js, web/screens/overview-charts-category.js

## Acceptance criteria
- [ ] One extra read in `draw()`: `v_transactions` select `spend_amount, category_id, tag_ids` for `month`, `neq('spend_amount', 0)`. Read is optional: a failure hides the card only (like `opt()`), never breaks Overview. No schema/view change.
- [ ] Rows filtered with `isSpending` (306), then `breakdown(rows, r => r.tag_ids)`. Tag name/colour from `tags()`; disabled tags handled per design.
- [ ] Card uses the shared ranked-list component (no copy of `whereCard` markup); drill-down to `#transactions?tag=<id>&month=<m>`; top-N + Other per design; overlap note text shown; empty state per design.
- [ ] USD mode: amounts converted like the category card.
- [ ] EN + AR texts.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Share donut by tag. Report page.

## Result
Done. Files: web/screens/overview-charts-category.js (`tagCard`, EN+AR texts), web/screens/overview.js (extra optional `v_transactions` read in `draw()`, `tagRows` passed via `data`, grid placement, `of_sal` keys deleted), web/style.css (`.span-half`, 3 of 6 columns on desktop).
- Layout: Where it went + Spending by tag span 3+3, pace chart `full`, one column on mobile. If the tag read fails the card is hidden and "Where it went" stays half width.
- Overlap note is a `<p>` in the card under `rankList` (rankList has no `note` option). Tag tile uses `ico('tag')`; Other uses the same icon as the category card (design says `dots`, same gap as 304).
- Not done: empty state has no "Manage tags" action (rankList empty has no action slot). Not checked in a browser. Tags read assumes `tags.color`/`color_hex` like categories.
- `node --test web/tests/`: 334 pass, 0 fail.

Follow-up (gaps closed): `rankList` got `note` (info line under the list) and `empty.action {label,href}`; tag card uses both ("Manage tags" -> `#settings?tab=tags`, the tabs deep link). Tag colour columns checked in migrations 005/009: `color` + `color_hex`, as used. "Where it went" is `full` when the tag card is null, else `span-half`. Other-row icon: design names `dots` for the tag card only, not the category card, so one shared icon kept (no change). Tests: 336 pass (2 new in rank-list.test.mjs). Open: not checked in a browser.

Fixes after review (315): salary KPI no longer links (Transactions ignores `kind`); tag read pages with `.order('id').range()` until a short page (`tagRowsOf` in overview.js, no helper existed in data.js); "All tags" -> `#settings?tab=tags`; `k_fix_h` split uses control-character markers like the rest of the file; `tag_alt` deleted, tag rows reuse `drill`. 341 tests pass.
