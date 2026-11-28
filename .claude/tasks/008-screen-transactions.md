# 008 — Screen: transactions list

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** superseded by 031, 032 (2026-11-28; planned against the old design 004, re-planned against the approved 013/014 design)
- **Depends on:** 005
- **Can run in parallel with:** 006, 007, 009

## Goal
Searchable, filterable transaction list with per-transaction category override and note.

## Files
- `web/screens/transactions.js` only.

## Context (read only these)
- `docs/design/dashboard/README.md` (transactions section), prototype
- `web/api.js`, `web/app.js` (contract only)
- `supabase/migrations/001_schema.sql` → `v_transactions`, `transactions`, `accounts`, `categories`

## Behaviour
- Read `v_transactions` ordered by `occurred_at desc`, filtered server-side: `month` (eq, default current), `account_id` (eq), `category_id` (eq), `kind` (eq), merchant search (`merchant_id ilike %q%`). Page size 100 with "load more" (`range`).
- Search input value passed as a PostgREST filter value via supabase-js methods (no string-built filter expressions, so commas/parentheses in input cannot inject filters).
- Edit: `update transactions set category_override = X|null, note = Y where id = T`. Empty note saves `null`. Row refreshes from `v_transactions`.

## Acceptance criteria
- [ ] Each filter alone and combined narrows the list correctly (checked against SQL on the same filter).
- [ ] Search for `a,b)` does not error or widen results.
- [ ] Setting an override changes that row's category in `v_transactions` and nowhere else; clearing it restores the merchant/kind category.
- [ ] Note saved and shown after reload; rendered via `textContent`.
- [ ] Load more fetches the next 100 without duplicates.
- [ ] Only `web/screens/transactions.js` changed.

## Out of scope
- Export, sorting options, editing amounts, deleting.

## Result
<!-- Filled by the agent when done. -->
