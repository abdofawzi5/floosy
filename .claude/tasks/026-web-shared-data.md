# 026 — Web shared data: categories, tags, accounts, settings, rates

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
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
Files changed: `web/data.js` (new). Nothing else.
- Cached `load()` (one parallel round of 5 queries; concurrent callers share one request; failures not cached); `invalidate()` and `floosy:data-changed` clear it. Met (by reading).
- `pickable(list, keepId)` and `name(item, lang, marked)`; `marked=true` adds "(disabled)" / Arabic equivalent. Met.
- Supabase errors thrown as `Error(message)`, none swallowed. Met.
- Only `web/data.js` changed. Met.
- `category/tag/userCategories/defaultCurrency/monthRate` read the cache, so call `await load()` first. `monthRate(month)` takes 'YYYY-MM' and returns the `v_month_rates` row.
- Unverified: not run against the live API. `node --check` run on the file.
