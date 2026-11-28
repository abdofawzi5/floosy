# 015 — Migration 004: cash expenses, ATM out of spending, USD columns, views

- **Role:** executor
- **Complexity:** complex   → model: opus (RLS, grants, column guard on bank rows, view rewrite)
- **Status:** done (written, not applied)
- **Depends on:** none (001–003 applied live)
- **Can run in parallel with:** 023, 024, 045, 047 (different files)

## Goal
Write `supabase/migrations/004_cash_usd.sql` so that: manual cash expenses are stored as `transactions` rows and count as spending; ATM withdrawals no longer count as spending; every USD row can carry a rate and an EGP amount; the views expose the new totals. `ingest()` is not changed. Do not apply it (task 021 does).

## Context (read only these)
- `supabase/migrations/001_schema.sql`, `002_tighten_function_access.sql`, `003_owner_rls.sql`
- `docs/design/dashboard/DESIGN.md` → "Cash rules", "USD rules", "Data and token changes needed" items 1–8
- This file

## Design (decided by planner; do not re-decide)
**transactions: new columns and checks**
- `source text not null default 'sms' check (source in ('sms','manual'))`. Default keeps `ingest()` unchanged.
- `description text` (manual "where / what"; null for SMS rows).
- `fx_rate numeric(18,8) check (fx_rate > 0)` (widened by 048), `fx_source text check (fx_source in ('api','manual'))` (user decision 2026-11-28: rates come from an online API, filled by the Mac sync (043, 044); a rate set by hand wins); table checks `(fx_rate is null) = (fx_source is null)` and `currency <> 'EGP' or fx_rate is null` (048: any foreign currency).
- `amount_egp numeric(14,2) generated always as (case when currency = 'EGP' then amount when fx_rate is not null then round(amount * fx_rate, 2) end) stored`. No trigger: a rate change recomputes it. Null = pending, which now only means the rate fetch has not succeeded yet. Pending rows stay out of the totals (user confirmed 2026-11-28).
- `kind` check: add `'cash_expense'` (drop and re-add the check constraint).
- Manual-row shape check: `source = 'sms' or (kind = 'cash_expense' and currency = 'EGP' and amount > 0 and bank = 'cash' and account_id is null and merchant_id is null and category_override is not null and btrim(coalesce(description,'')) <> '')`, plus `kind <> 'cash_expense' or source = 'manual'`.
- `id` default: `'manual:' || gen_random_uuid()`. `ingest()` always sends its own id.
- raw_sms link: drop the FK on `transactions.id`; add `sms_id text generated always as (case when source = 'sms' then id end) stored references raw_sms(id)`. Check first that the live Postgres version allows a FK on a stored generated column (no ON UPDATE/DELETE action). If it does not, stop and report; do not invent another scheme.

**Guard trigger** `transactions_guard()` BEFORE UPDATE, `set search_path = ''`, execute revoked from public/anon/authenticated:
- If `old.source = 'sms'`: raise when any of `occurred_at, bank, account_id, kind, currency, amount, merchant_id, source, description` changed. (Column grants are table-wide, so this is what keeps bank amounts read-only.)
- If `old.source = 'manual'`: raise when the Cairo date of `new.occurred_at` is after today in Cairo.

**Grants** (authenticated; on top of 003's):
- `insert (source, bank, kind, currency, occurred_at, amount, description, category_override, note)`
- `update (occurred_at, amount, description, fx_rate, fx_source)` (003 already grants `category_override, note`)
- `delete`

**Policies** (all `to authenticated`, `(select public.is_owner())`):
- `owner_insert_manual` with check: owner and `source = 'manual' and kind = 'cash_expense' and currency = 'EGP' and bank = 'cash'` and Cairo date of `occurred_at` <= Cairo today.
- `owner_delete_manual` using: owner and `source = 'manual'`. No delete on SMS rows.
- Keep 003's `owner_update`.

**Views** (drop `v_monthly_totals`, `v_monthly_summary`, `v_spending`, `v_transactions` in that order, recreate with `security_invoker = true`, re-grant `select` to authenticated; `v_review` is untouched):
- `v_transactions`: `t.*`, the same `category_id` and `month` as 001, then
  - `spend_amount` (EGP): `charge`, `cash_expense` → `amount_egp`; `refund` → `-amount_egp`; everything else (including `atm`) → 0. Pending USD gives null.
  - `rate_pending boolean` = `currency <> 'EGP' and amount_egp is null and kind in ('charge','refund')`.
- `v_spending`: as 001 but `c.type in ('expense','installment')` (no `cash`) and `spend_amount <> 0` (null drops out).
- `v_monthly_summary`: `month, category_id, category_name, spent_egp = sum(spend_amount)` (all currencies, EGP), `foreign_egp` (currency not EGP; was `usd_egp`, renamed by 048), `tx_count` (non-refund). `spent_usd` is removed.
- `v_monthly_totals`, one row per month:
  - from `v_spending`: `spent_egp`, `card_egp` (kind charge, currency EGP), `foreign_egp` (kind charge, currency not EGP), `foreign_count`, `cash_spent_egp` (kind cash_expense), `refunds_egp` (positive), `subscriptions_egp`, `installments_egp`, `tx_count`. Invariant: `spent_egp = card_egp + foreign_egp + cash_spent_egp - refunds_egp` (each coalesced to 0).
  - from `v_transactions`: `cash_withdrawn_egp` (atm, EGP), `transfers_out_egp`, `transfers_in_egp`, `salary_egp`, `card_repayments_egp` (salary and card repayments EGP only since 048), `foreign_pending_count`, `foreign_pending` (jsonb `{currency: sum of amount}` where `rate_pending`; replaced `usd_pending_usd` in 048).
  - `spent_usd` and `cash_egp` are removed.
- Outgoing transfers stay outside spending (user confirmed 2026-11-28). Cash entries are EGP only (confirmed).

## Acceptance criteria
- [ ] New file `supabase/migrations/004_cash_usd.sql`. `git diff --exit-code supabase/migrations/00[1-3]_*.sql` is clean.
- [ ] Header comment says what changes and why, in plain words. No real data, uuid or token anywhere.
- [ ] The file contains no `create or replace function ingest` and no change to `merchant_categories`.
- [ ] Every new or recreated table/view has explicit grants (003 removed default privileges) and RLS enabled where it is a table.
- [ ] All design points above are present; anything you could not do is listed in Result.
- [ ] Not applied to the live DB. If the main session confirms the user allows it, run the file once inside `begin; … rollback;` via Supabase MCP `execute_sql` and record pass or the error in Result; otherwise leave the run to 018.
- [ ] `python3 -I mac-sync/sync.py --dry-run` still runs.

## Out of scope
- Tags, categories, settings, `fx_rates` (016, 017). Tests (018, 019). Fetching rates (043 RPCs, 044 sync). Any web code.

## Result
- **File:** `supabase/migrations/004_cash_usd.sql` (new). Not applied; no live DB call of any kind (no go-ahead; live apply is 021, rolled-back run is 018).
- **Checks run:** `git diff --exit-code supabase/migrations/00[1-3]_*.sql` clean; grep shows no `create or replace function ingest` / `merchant_categories` change (only comments); no uuid or token in file; `python3 -I mac-sync/sync.py --dry-run` runs. No local Postgres, so the SQL was not parsed: first syntax check is 018.
- **All design points present.** Choices inside the design:
  - `subscriptions_egp` now sums all currencies in EGP (001 was EGP-only); `installments_egp` same. Matches "EGP across both currencies".
  - `salary_egp`, `card_repayments_egp` keep 001's no-currency filter.
  - `amount_egp` and `sms_id` added in separate `alter table` statements so they can read columns added just before.
  - Guard compares the listed columns as one row with `is distinct from`. `fx_rate`/`fx_source`/`category_override`/`note` stay editable on SMS rows.
- **Needs live check in 018/021:**
  - FK on a stored generated column: allowed since PG 12 per the CREATE TABLE docs, as long as there is no ON UPDATE CASCADE/SET NULL/SET DEFAULT or ON DELETE SET NULL/SET DEFAULT (we use the default NO ACTION). Live version not checked.
  - Constraint names `transactions_id_fkey` and `transactions_kind_check` are Postgres defaults from 001; plain `drop constraint` (no `if exists`) so a wrong name fails loudly instead of leaving the old check.
  - Existing rows pass the new checks (all get `source = 'sms'`, null fx) and every existing id is in `raw_sms`, so the `sms_id` FK validates.
- **Risks / notes for others (not fixed):**
  - A non-USD foreign-currency charge (e.g. EUR) can never get a rate (`currency = 'USD' or fx_rate is null`), so it stays `rate_pending` and out of totals forever; `usd_pending_*` would also count it. Fine while the parser only emits EGP/USD. (Fixed in place by 048.)
  - `usd_pending_usd` sums `amount` of pending refunds as positive, per spec.
  - A cash expense whose `category_override` is a category of type `cash`/`transfer`/`income` drops out of `v_spending`; the web form (027) should only offer expense/installment categories.
  - Adding two stored generated columns rewrites `transactions` (brief lock); fine at this size.
