# 033 — Web: Review (assign, bulk assign, make a rule)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (unverified in browser)
- **Depends on:** 026
- **Can run in parallel with:** 027, 028, 031, 034, 035
- **Supersedes:** 006

## Goal
The owner sorts uncategorised merchants from `v_review`, one at a time or in bulk, and can turn a choice into a rule.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Review, Categories and tags in the product (Review), Decisions 5–6
- `docs/design/dashboard/prototype.html` (Review markup)
- `supabase/migrations/001_schema.sql` → `v_review`, `merchants`, `rules`, the categorise triggers; `003_owner_rls.sql` → grants
- `web/data.js`, `web/ui.js`, `web/format.js`, `web/api.js`

## Behaviour
- Cards from `v_review` (already sorted): checkbox (hit area enlarged to 44px, README item 20), merchant id, charges, total EGP, last seen, collapsible example message, category select (`pickable(userCategories())`, with the preview chip) and "Assign", and "Make a rule" (pattern prefilled with the merchant id, trimmed and not blank, plus a category; "Save rule and assign").
- Assign: `update merchants set category_id` for that id. Bulk: one `update … in (ids)` call from the sticky "N selected" bar (categories only, no rule). Rule: `insert rules (priority 100, pattern, category_id)` and then assign; reload the list (the trigger re-categorises other matching merchants). Shortcut: fixed priority 100 beats the seeded rules; upgrade if a rule-ordering UI is ever needed.
- A sorted row disappears at once with a toast and no undo. Assign with no category: the select gets `aria-invalid` and focus. Empty state: "All caught up". `dataChanged()` after each write (the badge updates).
- A rule pointing at a disabled category keeps working (open question 16).

## Acceptance criteria
- [ ] Single assign: the row disappears; `merchants.category_source = 'manual'`; old transactions show the new category in `v_transactions`.
- [ ] Bulk assign of 3 does one request and all 3 disappear.
- [ ] A rule `ZZTEST SHOP` also removes `ZZTEST SHOP 2` after the reload. A blank pattern is blocked in the UI.
- [ ] The example SMS renders via `textContent` (made-up `<img src=x onerror=alert(1)>` shows as text).
- [ ] EN/AR, light/dark, 375 and 1280, keyboard operable.
- [ ] Only `web/screens/review.js` changed.

## Out of scope
- Editing or deleting rules. Undo.

## Result
- Files: `web/screens/review.js` (rewritten); CSS appended to `web/style.css` under `/* ---- 033 review ---- */` (44px checkbox hit area; most review CSS already existed).
- Criteria: single assign, bulk (one `update ... in`), rule (insert priority 100, then assign; reload), blank pattern blocked, SMS via textContent, empty state, aria-invalid + focus on missing category, dataChanged after writes: implemented. Not run against live API or browser; EN/AR, light/dark, 375/1280 and keyboard unverified. `node --check` passes. Only review.js (+ CSS append) changed.
- Notes: `categoryChip` in ui.js reads `name_en`, but categories have `name`; review.js adapts locally (chipCat). Other screens using categoryChip with raw rows may show blank English names.
- Shared changes wanted: none. Nav badge in app.js refreshes only on its own triggers; if it does not listen to `floosy:data-changed`, it will lag after assigning.
