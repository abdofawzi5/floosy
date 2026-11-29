# 114 — Migration 013: weekly check-ins and the "worth it?" rating

- **Role:** executor
- **Complexity:** complex   → model: opus (trigger, grants, policies on bank data: opus)
- **Status:** done (written, not applied)
- **Depends on:** 105 (numbering), 083 (011 redefines transactions_guard and v_review)
- **Can run in parallel with:** 115, 120–125

## Goal
Write `supabase/migrations/013_checkin_worth_it.sql`: a `worth_it boolean` on transactions (null = not rated) and a `checkins` table for the weekly check-in streak, plus a monthly regret view.

## Context (read only these)
- supabase/migrations/004_cash_usd.sql (transactions_guard), 005 (v_transactions), 011 (from 083: latest guard, v_review)
- docs/design/checkin/DESIGN.md if already approved (120)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [x] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [x] Only the new migration file is written. It is NOT applied (the apply task does that).
- [x] `transactions.worth_it boolean` (null default); `grant update (worth_it)`; `transactions_guard` redefined so SMS rows (and later statement rows) stay read-only except category, note, rate AND worth_it; everything else identical to 011.
- [x] `checkins(week_start date primary key, done_at timestamptz, reviewed int, changed int)` with a check that `week_start` is the design's week-start day (Cairo; Saturday unless 120 says otherwise), stated in the header; owner select/insert/update.
- [x] `v_transactions` recreated so it exposes `worth_it` (same other columns, same grant); dependent views recreated if Postgres requires.
- [x] `v_monthly_regret` (security_invoker): month × category, sum of amount_egp where worth_it = false, count; grant select to authenticated.
- [x] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web code.

## Result
- Wrote `supabase/migrations/013_checkin_worth_it.sql` only. Not applied.
- `transactions.worth_it boolean` (null = not rated) + `grant update (worth_it)`.
- `transactions_guard`: 011 body; read-only branch now `old.source <> 'manual'` (fail-closed for a future statement source; same behaviour today). worth_it is not frozen. Trigger kept (function replaced only).
- `checkins(week_start date pk, done_at, reviewed, changed)`: week_start must be a Saturday (isodow 6, Cairo date; 120 has no DESIGN.md yet, so the task default). counts >= 0, changed <= reviewed. RLS on; owner select/insert/update (no delete); insert refuses a future week; revoke all from anon/authenticated, then column grants.
- `v_transactions`: 005 body with transaction columns listed by name (t.* would put worth_it mid-list and break create or replace) and `worth_it` appended last. Dependents unchanged (their columns do not change), so no drop/recreate.
- `v_monthly_regret` (security_invoker): month, category_id, regret_egp (sum amount_egp, 0 if all pending), tx_count; charge and cash_expense rows with worth_it = false. Select to authenticated.
- ingest() not changed.
- Checks: no Postgres available (Docker daemon off), so text checks only: column order matched against 001 + 004 (id..note, source, description, fx_rate, fx_source, amount_egp, sms_id), latest v_transactions is 005 (009-012 do not touch it), guard diffed against 011. Self-check SQL in the file footer for after apply.
- Notes (not fixed): v_spending is `v.*` frozen at creation, so it does not expose worth_it; recreate it later if the web needs worth_it there. If 120 picks a different week-start day, a new migration must change the checkins check.
