# 022 — Docs: data model, security and design status after 004–008

- **Role:** executor
- **Complexity:** simple   → model: haiku (docs only)
- **Status:** todo
- **Depends on:** 021, 047 (both edit `docs/design/dashboard/DESIGN.md`)
- **Can run in parallel with:** anything except 024 (both edit `docs/ARCHITECTURE.md`)

## Goal
Bring `docs/ARCHITECTURE.md` in line with migrations 004–006, and fix the stale approval line in the dashboard design doc.

## Context (read only these)
- `docs/ARCHITECTURE.md` → Data model, Security, Decisions
- Tasks 015, 016, 017, 043, 044, 045 → Design sections
- `docs/design/dashboard/DESIGN.md` lines 1–5 only

## Acceptance criteria
- [ ] Data model lists: manual cash rows in `transactions` (`source`, `description`, `kind = cash_expense`), USD columns (`fx_rate`, `fx_source`, generated `amount_egp`), category look fields, `tags`, `transaction_tags`, `category_tags` (since/until), `settings`, `fx_rates`, `v_month_rates`, and the tag arrays on `v_transactions`. The "category order" list says cash expenses use their own category and ATM is no longer spending.
- [ ] Components: the Mac sync also fetches USD→EGP rates (dependency arrow to the API).
- [ ] Security lists the owner write rights added (manual rows only; fx on USD rows; categories/tags without delete; untagging allowed) and the `transactions_guard` trigger.
- [ ] One Decision line per choice: manual rows in `transactions` with a generated `sms_id` FK; generated `amount_egp`; rates fetched by the Mac sync from the keyless currency API with its mirror as fallback, written through token-gated RPCs (only the date leaves the Mac); `categories.name` kept as the English name; `set_category_tag` RPC (security invoker).
- [ ] `DESIGN.md` lines 3 and 5 say "Approved by the user 2026-11-28" instead of PENDING. Nothing else in `docs/design/` changes.
- [ ] Only these two files changed.

## Out of scope
- The `web/` section (024 adds it).

## Result
<!-- Filled by the agent when done. -->
