# 178 — Live tests for migration 020

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security tests: never below sonnet)
- **Status:** done (run live 2026-12-01, rolled back)
- **Depends on:** 177
- **Can run in parallel with:** none

## Goal
Write `supabase/tests/live/020_check.sql` (rolled back, made-up rows) and update `rls_check.sql` / `views_check.sql` for the new columns, grants and hidden filter.

## Context (read only these)
- supabase/migrations/020_sms_edits_hidden.sql (header + footer self-checks)
- supabase/tests/live/018_check.sql, supabase/tests/live/README.md, supabase/tests/live/check_embed.py
- supabase/tests/rls_check.sql, supabase/tests/views_check.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] 020_check.sql embeds 020 like 018_check.sql does; `check_embed.py 020_check.sql 020_sms_edits_hidden.sql` prints IDENTICAL.
- [ ] As `authenticated` owner, on a made-up SMS row (one with a merchant, one without): kind, account, rate, description, note, category, hidden can be changed; amount, occurred_at, currency, merchant_id cannot; writing `bank_values` directly has no effect.
- [ ] First edit stores the old value in `bank_values` (description from null too); a second edit keeps the first original; setting the bank value back removes the key; filling a pending rate stores nothing; `edited` in `v_transactions` is true for a kind/account/rate/description change, false for a note, category override, tag or merchant rename alone.
- [ ] `bank` follows a changed account and is restored on reset.
- [ ] Manual and statement rows: hidden cannot be set true; statement rows still read-only.
- [ ] `anon` cannot update any of the new columns.
- [ ] Hidden row: absent from v_transactions, v_spending, v_monthly_summary, v_monthly_totals (incl. fees), v_review, v_monthly_regret; totals change by exactly its amount.
- [ ] Resync: calling `ingest()` again with the same made-up payload (as `--full` does) leaves edited columns, `bank_values` and `hidden` unchanged, and still fills a null `fee_egp`.
- [ ] Merchant rename: owner updates a made-up merchant's `display_name`; replaying `ingest()` with a row for that merchant keeps the new name, adds no merchant (count unchanged), and the merchant keeps its category; a rules change (`rules_changed`) does not touch `display_name`.
- [ ] Everything rolled back; only made-up data.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Applying the migration; editing 020 (report findings to 177 instead).

## Result
- Wrote `supabase/tests/live/020_check.sql` (one transaction, embeds 020 verbatim, fail-fast `020 FAIL: <name>`, ends `raise notice` + `rollback;`). `check_embed.py 020_check.sql 020_sms_edits_hidden.sql` prints IDENTICAL. Covers every criterion above with ZZTEST data (months 2000-03..05).
- NOT run (no DB access); not syntax-checked (no local Postgres). Main session runs it via Supabase MCP.
- `rls_check.sql` / `views_check.sql` left unchanged: they embed only 003..010 and have no 011+ coverage (no worth_it, fee_egp, v_transactions edits), so 020 columns/views do not fit there; 020_check.sql is the regression for 020.
- Migration bugs found: none by reading.

**Live run 2026-12-01 (main session, Supabase execute_sql, one transaction, rolled back):** `020 PASS: 180 assertions, 0 FAIL (migrations: 020:embedded)`. Two test-only bugs fixed on the way, none in 020: (1) `merchant_id = null` is a no-op on a row with no merchant, so it is allowed there; (2) `pg_temp.run` uses `EXECUTE ... INTO`, so INSERT/UPDATE setup statements need `returning 1` (they had failed silently). The pass line is now a deliberate exception, like the other live checks. Afterwards: no new columns live, no ZZTEST rows, owner and token unchanged. rls_check.sql / views_check.sql not extended (they only cover 003-010).
