# 305 — Pure KPI maths for Overview

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 301 (approved by user)
- **Can run in parallel with:** 303, 304, 306

## Goal
Add one pure function to `overview-calc.js` that returns the KPI values the 301 design picked, from data Overview already loads. No DOM.

## Context (read only these)
- docs/design/overview-kpis/DESIGN.md (KPI list and formulas)
- web/screens/overview-calc.js (`totals`, `delta`, `daysIn`, `left`), web/screens/chart-category-calc.js (`ranked`)
- web/tests/overview-calc.test.mjs

## Files touched
web/screens/overview-calc.js, web/tests/overview-calc.test.mjs

## Acceptance criteria
- [ ] `kpis({ row, prev, summary, categories, month, today })` (or the design's inputs) exported; returns EGP numbers only (the screen converts), null where a KPI has no value (e.g. no previous month, no category spending).
- [ ] Each formula matches the design exactly. Average per day divides by days so far in the current month and by days in month for a closed month; never divides by 0.
- [ ] Uses `totals()`/`ranked()`; no copy of their logic.
- [ ] Tests with made-up numbers: current month, closed month, empty month, no previous month. `selfCheck()` extended if the file keeps one.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Rendering (307). Any new database read.

## Result
Done. `kpis({ row, prev, month, today })` added to web/screens/overview-calc.js (today = Cairo ISO day). Returns `{ salary|null, perDay|null, days, txCount, fixed, subs, inst, fixedChange|null }`, EGP only. Uses `totals()` and `delta()`. `summary`/`categories`/`ranked()` not needed: the design dropped Top category, so all four KPIs come from the totals row. perDay null only for a future month; no spending gives 0. Tests added in web/tests/overview-calc.test.mjs; selfCheck extended. `node --test web/tests/`: 327 pass.
