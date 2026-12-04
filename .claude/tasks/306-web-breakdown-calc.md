# 306 — Pure "spend by key" maths (tags, merchants, categories)

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 301 (approved by user)
- **Can run in parallel with:** 303, 304, 305

## Goal
One pure helper that sums spend per key from transaction rows, where a row may have several keys (tags). Used by the Overview tag card (308) and the Report (312).

## Context (read only these)
- web/screens/chart-category-calc.js (style of a pure calc file with `selfCheck`)
- Data fact: rows come from `v_transactions` (`spend_amount` EGP, may be null for pending foreign rows; `tag_ids` text[]; `merchant_id`; `category_id`).

## Files touched
web/screens/breakdown-calc.js (new), web/tests/breakdown-calc.test.mjs (new)

## Acceptance criteria
- [ ] `breakdown(rows, keysOf)` exported: `keysOf(row)` returns an array of keys; result `[{ id, spent, count }]` sorted by spent desc, only `spent > 0`. A row with two keys adds its full amount to both. Null/NaN `spend_amount` is skipped. Refunds (negative) reduce their keys' totals.
- [ ] `isSpending(row, categoriesById)` exported: true when `spend_amount` is a non-zero number and the row's category `type` is `expense` or `installment` (mirrors `v_spending`, migration 004).
- [ ] Tests with made-up rows: multi-tag row, empty keys, refund, null amount, non-spending category type.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Rendering, database reads.

## Result
- Files: web/screens/breakdown-calc.js (new: `breakdown`, `isSpending`, `selfCheck`), web/tests/breakdown-calc.test.mjs (new, 4 tests).
- Decisions: `categoriesById` is a Map (same as `ranked` in chart-category-calc.js). Zero-amount rows are skipped and not counted (they add nothing to v_spending either). Duplicate keys on one row count once.
- Checked: `node --test web/tests/` → 332 pass, 0 fail. `selfCheck()` runs clean.
- Not done: no lint script in repo, so none run. graphify not updated (per instructions). Nothing committed.
