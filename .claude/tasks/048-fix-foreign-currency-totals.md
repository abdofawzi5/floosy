# 048 — Count every foreign currency in totals (fix in 004–007 before first run)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (views and checks; no RLS/grant/ingest change). Run by the 043 agent, which has the context.
- **Status:** done (written, not applied)
- **Depends on:** 015, 017, 043 (all written, none applied)
- **Can run in parallel with:** 025 (web/ only)

## Why
004's views count USD only (`currency = 'USD'`). After 007, any foreign currency can get a rate. A EUR charge with a rate then counts in `spent_egp` but in neither `card_egp` nor `usd_egp`, which breaks `spent_egp = card_egp + usd_egp + cash_spent_egp - refunds_egp`. `usd_pending_*` also counts non-USD rows. Small rates (e.g. IDR ≈ 0.003) lose precision in `numeric(12,4)`.

None of 004–007 is applied, so **edit those files in place**. This is allowed because they have never run anywhere. Do not add a new migration for this.

## Do
1. In `004_cash_usd.sql`:
   - Rename the USD-only rollups to cover every non-EGP currency: `usd_egp` → `foreign_egp`, `usd_count` → `foreign_count`, `usd_pending_count` → `foreign_pending_count`.
   - Replace `usd_pending_usd` with a per-currency breakdown, so amounts in different currencies are never summed together. Options: a jsonb `foreign_pending` of `{currency: amount}`, or drop the sum and keep only the count. Pick one and say why.
   - Use `currency <> 'EGP'` where the filters say `'USD'`.
   - Replace the `transactions_fx_usd_only` check with the foreign-only check that 007 currently adds.
   - Widen `fx_rate` to `numeric(18,8)`.
2. In `006_settings_fx_rates.sql`: widen `egp_per_unit` to `numeric(18,8)`.
3. In `007_fx_sync_rpcs.sql`: remove the drop/add of the fx constraint (004 now has it). Keep everything else.
4. Update the references in `.claude/tasks/019-*.md`, `028-*.md`, `030-*.md` (and any other task or `docs/design/dashboard/DESIGN.md` line that names `usd_egp`, `usd_count` or `usd_pending_*`) to the new names. The overview label stays "Dollar purchases" in the UI only if every foreign charge is USD; otherwise it reads "Foreign purchases, in EGP". Note this in 028.

## Acceptance criteria
- [ ] `grep -n "'USD'" supabase/migrations/004_*.sql` shows no total or pending filter limited to USD. `v_month_rates` in 006 may stay USD-only.
- [ ] The identity comment reads `spent_egp = card_egp + foreign_egp + cash_spent_egp - refunds_egp` and holds by reading for any currency.
- [ ] No sum anywhere adds amounts in different currencies.
- [ ] 007 no longer touches the fx constraint, and its token check, signatures and grants are unchanged.
- [ ] No live DB call; 001–003 and 008 untouched.

## Result
- **Files:** `supabase/migrations/004_cash_usd.sql`, `006_settings_fx_rates.sql`, `007_fx_sync_rpcs.sql` edited in place (never applied). Docs/tasks: `015`, `017`, `019`, `021`, `028`, `043` task files and `docs/design/dashboard/DESIGN.md` (items 5, 6, 17). 001–003, 005, 008 and `web/` untouched. No live DB call.
- **004:** `fx_rate numeric(18,8)`; `transactions_fx_usd_only` replaced by `transactions_fx_foreign_only` (`currency <> 'EGP' or fx_rate is null`). `v_monthly_summary.usd_egp` -> `foreign_egp`; `v_monthly_totals`: `usd_egp`/`usd_count` -> `foreign_egp`/`foreign_count` (`currency <> 'EGP'`), `usd_pending_count` -> `foreign_pending_count`, `usd_pending_usd` -> `foreign_pending` jsonb `{currency: amount}` (new CTE `p`). Header and inline comments say "foreign" now.
- **Pending choice:** jsonb per currency, not count-only, because the 028 notice shows the pending amount; jsonb keeps it while never adding two currencies.
- **Extra (same rule, "no sum across currencies"):** `salary_egp` and `card_repayments_egp` summed `amount` with no currency filter; they now filter `currency='EGP'`, like the ATM and transfer columns. A foreign salary or repayment is left out of them (none is parsed today).
- **006:** `egp_per_unit numeric(18,8)`. `v_month_rates` stays USD-only.
- **007:** constraint drop/add removed; `round(..., 4)` -> `round(..., 8)` to match the wider columns. Token check, signatures, grants unchanged.
- **Criteria:** (1) pass: the only `USD` text in 004 is comments and the jsonb example comment. (2) pass: the comment reads `spent_egp = card_egp + foreign_egp + cash_spent_egp - refunds_egp`. EGP and non-EGP charges together cover every charge, and `refunds_egp` covers every refund, so the identity holds by reading for any currency. (3) pass by reading: every `sum(amount)` is filtered to EGP or grouped by currency; the `sum(spend_amount)` sums are all EGP. (4) pass. (5) pass (`git diff` empty for 001–003 and 008).
- **Not checked:** the SQL was never run (no local Postgres). 005's comment "a pending USD row" (005 line 172) is stale wording only; I left it alone because 005 is out of scope. `docs/design/dashboard/prototype.html` has an i18n key named `usd_egp`, a UI string and not a view column; left alone.
