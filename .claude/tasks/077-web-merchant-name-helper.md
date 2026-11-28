# 077 — Web: shared merchant name helper in data.js

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 054 (owns web/data.js until done)
- **Can run in parallel with:** 073, 074, 075, 076

## Goal
One helper that turns a merchant id into what the owner sees: the display name, falling back to the id. Every screen uses it (078, 079).

## Context (read only these)
- web/data.js (`load()` cache, `invalidate` on `floosy:data-changed`)

## Acceptance criteria
- [ ] `load()` also fetches `merchants` with `select('id, display_name')` only (never `logo_data`: too heavy for every screen) and keeps it in the cache.
- [ ] `export const merchantName = id => ...` returns the trimmed `display_name` when set and non-empty, else `id`; for a null/empty id returns `''`. Works before `load()` finished (falls back to id).
- [ ] Cache refreshes after `dataChanged()` (already via `invalidate`); no new event.
- [ ] Callers render it with `textContent` (document in a one-line comment); no other file changed.
- [ ] Small assert-based check (or a test in the 037 web test setup if it exists by then) for: name set, name null, blank name, unknown id, empty id.

## Out of scope
- Using it in screens (078, 079). Search by display name in Transactions.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
