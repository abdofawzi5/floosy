# 153 — Migration 018: fee kind (only if 151 decided a DB change)

- **Role:** executor
- **Complexity:** complex   → model: opus (constraints on bank data, views: opus)
- **Status:** todo
- **Depends on:** 151, 160 (016 redefines transactions constraints)
- **Can run in parallel with:** 152

## Goal
Write `supabase/migrations/018_fee_kind.sql`: allow the fee kind in the transactions kind check and count it in views per the 151 decision.

## Context (read only these)
- supabase/migrations/004_cash_usd.sql (kind check), 011 (manual kinds), 016 (160)
- supabase/migrations/008_token_fail_closed.sql (ingest: confirm it needs no change)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [ ] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [ ] Only the new migration file is written. It is NOT applied (the apply task does that).
- [ ] Kind check extended; manual rows cannot use the fee kind unless the design says so.
- [ ] v_spending / v_monthly_totals include or exclude fees exactly as decided; a `fees_egp` column added to v_monthly_totals if the design needs it.
- [ ] ingest() unchanged (state the check in the header); if it must change, stop and report.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- Fees count in spending totals AND get their own card. If 150 finds no SMS that shows FX costs, show bank fees only and say so on the card.
