# 021 — Apply migrations 004–008 to the live DB and re-run the checks

- **Role:** executor
- **Complexity:** normal   → model: sonnet (live DB change with RLS; never below sonnet)
- **Status:** done
- **Depends on:** 020 and 046 (both approved), and the user's explicit go-ahead
- **Can run in parallel with:** 023, 024, 025

## Goal
Apply `004_cash_usd`, `005_categories_tags`, `006_settings_fx_rates`, `007_fx_sync_rpcs`, `008_token_fail_closed` in order with Supabase MCP `apply_migration`, then prove nothing broke.

## Context (read only these)
- `supabase/migrations/004_*.sql` … `008_*.sql`
- `supabase/tests/rls_check.sql`, `supabase/tests/views_check.sql`

## Acceptance criteria
- [ ] The user confirmed in this session before the first `apply_migration` (it changes the live DB).
- [ ] Applied in order 004–008; `list_migrations` shows all five.
- [ ] `rls_check.sql` and `views_check.sql` run clean on the live state (rolled back); counts recorded in Result.
- [ ] `get_advisors` (security): no new errors; any new warning explained in Result.
- [ ] The user runs `python3 -I mac-sync/sync.py`; it finishes with counts and no error, and `foreign_pending_count` summed over all months drops to 0 or to the number of dates the API could not serve (record counts only).
- [ ] No real rows, amounts or ids written into this file or the WORKLOG.

## Out of scope
- Editing migrations (on failure stop, record the error, and send it back to the owning task).

## Result
Applied 2026-11-28 by the main session (agents have no DB tool), after the user's go-ahead in chat.
- `apply_migration` 004, 005, 006, 007, 008 in order; each returned success. The stored statement text of each has the same md5 as the file in `supabase/migrations/` (trailing newline only).
- Pre-apply: `list_migrations` showed 001-003 only; owner_uid set (1 row, matches the one Auth user).
- Post-apply, counts only: every transaction is source sms; EGP rows have amount_egp = amount; sms_id = id on every row; rate_pending = 161 (176 foreign minus 15 declined, as expected); every category has name_ar; settings 1 row; v_monthly_totals and v_month_rates 43 months each; tags 0.
- `get_advisors` security: no errors. New warnings, all by design: `pending_fx_dates` and `set_fx_rates` are security definer and callable by anon (token-gated, like `ingest`); "anonymous access policies" on the new tables is the same generic lint as on 003's tables (every policy requires `is_owner()`). Leaked-password protection is still off (pre-existing).
- Live re-run (user, SQL editor, rolled back; report line `004:live ... 008:live`): rls_check 284/284 PASS, views_check 79/79 PASS. Afterwards: no test rows left, tags/category_tags/fx_rates empty, settings EGP, token and owner config rows intact.
- Sync (user): finished with no error; FX step filled 150 of 150 pending dates. After it, counts only: 133 rows rated by api in 3 currencies; 32 rows still rate_pending, all dated before 2024-03-02 (need a hand rate); `foreign_pending_count` summed = 32; fx_rates 33 USD months (api); 10 months before the API start have no USD rate, so they cannot be shown in USD until a hand rate exists.
- Escalations: none.
