# 114 — Migration 013: weekly check-ins and the "worth it?" rating

- **Role:** executor
- **Complexity:** complex   → model: opus (trigger, grants, policies on bank data: opus)
- **Status:** todo
- **Depends on:** 105 (numbering), 083 (011 redefines transactions_guard and v_review)
- **Can run in parallel with:** 115, 120–125

## Goal
Write `supabase/migrations/013_checkin_worth_it.sql`: a `worth_it boolean` on transactions (null = not rated) and a `checkins` table for the weekly check-in streak, plus a monthly regret view.

## Context (read only these)
- supabase/migrations/004_cash_usd.sql (transactions_guard), 005 (v_transactions), 011 (from 083: latest guard, v_review)
- docs/design/checkin/DESIGN.md if already approved (120)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [ ] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [ ] Only the new migration file is written. It is NOT applied (the apply task does that).
- [ ] `transactions.worth_it boolean` (null default); `grant update (worth_it)`; `transactions_guard` redefined so SMS rows (and later statement rows) stay read-only except category, note, rate AND worth_it; everything else identical to 011.
- [ ] `checkins(week_start date primary key, done_at timestamptz, reviewed int, changed int)` with a check that `week_start` is the design's week-start day (Cairo; Saturday unless 120 says otherwise), stated in the header; owner select/insert/update.
- [ ] `v_transactions` recreated so it exposes `worth_it` (same other columns, same grant); dependent views recreated if Postgres requires.
- [ ] `v_monthly_regret` (security_invoker): month × category, sum of amount_egp where worth_it = false, count; grant select to authenticated.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
