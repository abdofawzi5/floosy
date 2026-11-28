# 009 — Screen: subscriptions

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** superseded by 034 (2026-11-28; planned against the old design 004, re-planned against the approved 013/014 design)
- **Depends on:** 005
- **Can run in parallel with:** 006, 007, 008

## Goal
Read-only view of the `subscriptions` table: total monthly cost, upcoming renewals, price increases, stopped ones.

## Files
- `web/screens/subscriptions.js` only.

## Context (read only these)
- `docs/design/dashboard/README.md` (subscriptions section), prototype
- `web/api.js`, `web/app.js` (contract only)
- `supabase/migrations/001_schema.sql` → `subscriptions`; `mac-sync/analyze.py` `detect_subscriptions` (status values only)

## Behaviour
- One select of all `subscriptions` rows (small table), split client-side.
- Total monthly cost: sum `monthly_cost` of `status <> 'Probably stopped'`, **per currency** (EGP and USD shown separately).
- Renewals: `next_renewal` within today..today+7 and today..today+30 (Cairo date), sorted by date.
- Price increases: `previous_price is not null and amount > previous_price`, showing old → new. (`previous_price` is the first seen price, see Risks in plan.)
- Stopped/failing: `status in ('Probably stopped','Failing (declined)')`.

## Acceptance criteria
- [ ] With made-up rows (one each: active EGP, active USD, stopped, failing, renewal in 3 days, renewal in 20 days, price up, price down) each section shows exactly the right rows; price-down row is NOT under increases.
- [ ] Totals never add EGP and USD together.
- [ ] Null `next_renewal` rows do not break the renewals lists.
- [ ] Only `web/screens/subscriptions.js` changed.

## Out of scope
- Editing/cancelling subscriptions, reminders, notifications.

## Result
<!-- Filled by the agent when done. -->
