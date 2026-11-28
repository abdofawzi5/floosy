# 026 — Web shared data: categories, tags, accounts, settings, rates

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 021 (schema live), 025
- **Can run in parallel with:** 022, 034

## Goal
One cached module that every screen uses for lookups and pickers, so disabled-item rules live in one place.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Settings (014) "Disable / enable", Categories and tags in the product
- Tasks 016, 017 → Design (columns)
- `web/api.js`, `web/ui.js`, `web/i18n.js` (contracts)

## Files and exports
- `web/data.js`: `load()` (categories, tags, accounts, settings, `v_month_rates`, all in parallel, cached until `invalidate()`; `floosy:data-changed` invalidates), `category(id)`, `tag(id)`, `name(item, lang)` (`name` or `name_ar`), `palVar(color)` (`var(--pal-N)` or the grey token), `pickable(list, keepId)` (enabled only, plus `keepId` if it is disabled, so a row keeps its current value), `userCategories()` (types `expense` and `installment`, without `uncategorised`), `defaultCurrency()`, `monthRate(month)`.

## Acceptance criteria
- [ ] One network round per `load()` after the first (cached); `invalidate()` forces a reload.
- [ ] `pickable` hides disabled items except `keepId`; filters can list disabled items with "(disabled)" via `name`.
- [ ] Errors from Supabase are thrown with the message (screens show them); nothing is swallowed.
- [ ] Only `web/data.js` changed.

## Out of scope
- Any screen.

## Result
<!-- Filled by the agent when done. -->
