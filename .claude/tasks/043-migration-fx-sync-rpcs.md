# 043 — Migration 007: token-gated RPCs for the Mac sync to fill USD rates

- **Role:** executor
- **Complexity:** complex   → model: opus (new security-definer RPCs on the sync-token path)
- **Status:** done (written, not applied)
- **Depends on:** 015, 017
- **Can run in parallel with:** 016, 045, 023, 024, 047 (different files)

## Goal
Write `supabase/migrations/007_fx_sync_rpcs.sql` with two RPCs the Mac sync calls with its secret token: one lists the dates that still need a USD rate, one stores fetched rates. `ingest()` itself is not changed. Do not apply it (021 does).

## Decided with the user and coordinator (2026-11-28)
- The bank SMS carry no rate, so rates come from an open, keyless online API, fetched by the Mac sync (044). `fx_source` is `api` or `manual`. A hand rate always wins.
- Pending = the fetch has not succeeded yet. Pending rows stay out of the totals.

## Why the Mac sync and not a Supabase scheduled function
- The sync already runs whenever new SMS arrive, already holds the token, and already uses stdlib `urllib`. Rates are needed exactly when new USD rows land.
- A scheduled function would need `pg_cron` plus `pg_net` or an Edge Function: a new deploy target and a new place for a secret, with no gain for one user.
- Cost: if the Mac does not sync, rows stay pending. That is acceptable because it shows up as the designed "waiting for a rate" notice.

## Context (read only these)
- `supabase/migrations/001_schema.sql` → `ingest()`, `merchant_categories()` (token-check style), `002_*.sql`, `003_owner_rls.sql` (default privileges)
- `supabase/migrations/004_cash_usd.sql`, `006_settings_fx_rates.sql`
- Task 003 → Result (the fail-open token finding)

## Design (decided by planner)
Both functions: `language plpgsql security definer set search_path = ''`, fully qualified names, `revoke all … from public, authenticated`, `grant execute … to anon`. The token check fails closed from the start: raise `'bad token'` if the given token is null or empty, if the `ingest_token` row is missing, or if they differ.
- `public.pending_fx_dates(token text) returns table (day date)`: distinct Cairo dates of `transactions` where `currency = 'USD' and fx_rate is null and kind in ('charge','refund','declined')`, plus the last day of each month that has transactions but no `fx_rates` row (the current month counts as today) and has no `manual` row. Returns dates only, no amounts or merchants.
- `public.set_fx_rates(p jsonb) returns jsonb`: `p = {token, rates: [{day: 'YYYY-MM-DD', egp_per_usd: number}]}`, at most 1,000 items.
  - Reject the whole call if any `day` is not a valid date in the past or today (Cairo) or any rate is outside `1 <= r <= 1000`.
  - `update transactions set fx_rate = round(r, 4), fx_source = 'api' where currency = 'USD' and fx_rate is null and Cairo date = day`. It never touches a row that has a rate (so `manual` wins).
  - Monthly rate: when `day` is the last day of its month, or today, upsert `fx_rates (currency 'USD', month, egp_per_unit, source 'api')` with `on conflict … do update … where fx_rates.source <> 'manual'`.
  - Returns `{rows_filled, months_set}` counts only.
- The `transactions_guard` trigger from 015 must allow this update (it only touches `fx_rate`/`fx_source`); confirm and say so in Result.

## Acceptance criteria
- [ ] New file `supabase/migrations/007_fx_sync_rpcs.sql`; 001–006 unchanged; `ingest` and `merchant_categories` are not redefined here (045 fixes their token check).
- [ ] Both RPCs: definer, `search_path = ''`, anon-only execute, fail-closed token check, input validated before any write.
- [ ] No amount, merchant or SMS text is returned or logged by either RPC.
- [ ] Not applied (same rolled-back self-run rule as 015).

## Out of scope
- The fetch code (044). Tests (018, 019). Review (020).

## Result
- **File:** `supabase/migrations/007_fx_sync_rpcs.sql` (new). 001-006 and 008 untouched; `ingest` / `merchant_categories` not redefined. Not applied; no live DB call of any kind.
- **RPCs:**
  - `public.pending_fx_dates(token text) returns table (currency text, day date)`
  - `public.set_fx_rates(p jsonb) returns jsonb` with `p = {token, rates: [{currency, day: 'YYYY-MM-DD', egp_per_unit}]}`, returns `{rows_filled, months_set}`.
  - Both: plpgsql, security definer, `search_path = ''`, qualified names, `revoke all from public, authenticated`, `grant execute to anon`, token check in 008's fail-closed form.
- **Any foreign currency (note from 015):** pending rows are any `currency <> 'EGP'`, and items carry their currency. The `transactions_fx_foreign_only` check (`currency <> 'EGP' or fx_rate is null`) now lives in 004 (moved there by 048); 007 no longer touches it. Rates are rounded to 8 places (numeric(18,8) since 048). Month rows: only USD is listed as pending (only `v_month_rates` uses it), but `set_fx_rates` upserts the month row for any currency.
- **Choices not in the task:** item key is `egp_per_unit` (matches `fx_rates`) and needs `currency`. USD range is 1-1000 as specified; other currencies get 0.001-10000 (JPY is below 1 EGP, KWD is above 100). A USD month is also pending when its api row was fetched before the target day, so the current month refreshes daily and a month fetched mid-month is fetched again after it ends. Duplicate items are allowed (the second is a no-op on rows).
- **Guard (015):** `transactions_guard` only compares occurred_at, bank, account_id, kind, currency, amount, merchant_id, source, description for SMS rows, so an update of only `fx_rate`/`fx_source` passes. Manual rows are EGP, so they are never matched.
- **Checked:** by reading only. No local Postgres (no psql, Docker daemon off), so the SQL was not run; 018/021 must run it.
- **Gap for 019 / follow-up:** once EUR rows get a rate, they count in `spent_egp` but not in `card_egp` or `usd_egp` (both filter on EGP/USD), so the identity `spent_egp = card_egp + usd_egp + cash_spent_egp - refunds_egp` breaks for months with non-USD foreign charges. `usd_pending_*` also counts non-USD rows. Views not changed here (out of scope).

## Note from 015 (2026-11-28)
Migration 004 leaves any non-USD foreign charge (e.g. EUR) pending forever, and counts it in `usd_pending_*`. Fetch rates per transaction currency (the API has `{cur}.json` for any code), not only USD, or report the gap.
