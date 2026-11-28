# 006 — Screen: review inbox

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** superseded by 033 (2026-11-28; planned against the old design 004, re-planned against the approved 013/014 design)
- **Depends on:** 005
- **Can run in parallel with:** 007, 008, 009 (each touches only its own screen file)

## Goal
Owner categorises uncategorised merchants from `v_review`, one at a time or in bulk, and can turn a choice into a rule.

## Files
- `web/screens/review.js` only.

## Context (read only these)
- `docs/design/dashboard/README.md` (review section), prototype
- `web/api.js`, `web/app.js` (contract only)
- `supabase/migrations/001_schema.sql` → `v_review`, `merchants`, `rules`, `merchants_categorise`, `reapply_rules`

## Behaviour
- List from `v_review` (already sorted by total). Category options from `categories` (only types `expense`, `cash`, `installment`; skip `uncategorised`).
- Assign: `update merchants set category_id = X where id = M` (the trigger sets `category_source='manual'`; past and future tx follow via `v_transactions`). Row leaves the list.
- Bulk: select rows, pick one category, one `update ... where id in (...)` call.
- Make rule: insert into `rules (priority, pattern, category_id)` with pattern prefilled to the merchant id (editable, non-empty, trimmed). Priority 100 (shortcut: fixed priority, beats seeded rules; upgrade if rule ordering UI is ever needed). After insert, reload the list (the trigger re-categorises other matching non-manual merchants).
- Errors from Supabase are shown to the user; list not changed on failure.

## Acceptance criteria
- [ ] Assigning one merchant: row disappears; in SQL `merchants.category_source = 'manual'`; its old transactions show the new category in `v_transactions`.
- [ ] Bulk assigning 3 merchants does one request and all 3 disappear.
- [ ] Make rule with pattern `TEST SHOP`: new row in `rules`; another uncategorised merchant `TEST SHOP 2` leaves the list after reload.
- [ ] Empty pattern is rejected in the UI.
- [ ] Example SMS rendered via `textContent` (test with a made-up merchant named `<img src=x onerror=alert(1)>`: shows as text).
- [ ] Empty state shown when `v_review` is empty.
- [ ] Only `web/screens/review.js` changed.

## Out of scope
- Editing or deleting rules, creating categories, display names.

## Result
<!-- Filled by the agent when done. -->
