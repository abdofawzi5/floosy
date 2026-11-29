# 118 — Review migrations 013–015 and their tests

- **Role:** reviewer
- **Complexity:** complex   → model: opus (RLS, guard trigger, view change: opus)
- **Status:** done — approved, no critical or major findings (2026-11-29)
- **Depends on:** 117
- **Can run in parallel with:** 120–125, 135, 150

## Goal
Review 013–015 and tests. Read-only.

## Context (read only these)
- supabase/migrations/013_*.sql–015_*.sql
- supabase/tests/*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] Checked: guard still blocks every SMS column except category, note, rate, worth_it; views keep columns and grants; no anon access; regret view uses security_invoker.
- [x] Findings graded; criticals to 114/115/116.
- [x] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
Reviewer (opus), 2026-11-29. Read-only review of 013, 014, 015 and supabase/tests/live/013_015_check.sql (109/109 per manager, rolled back).

Verdict: **Approved. No critical, no major.**

Checked and OK:
- RLS on for checkins, monthly_letters, tag_ranges; every policy uses `(select public.is_owner())`. Nothing granted to anon; 003 default privileges also revoke. Tests cover anon denied and non-owner zero rows.
- Column grants: transactions +update(worth_it) only; checkins insert(all 4), update(done_at, reviewed, changed), no delete; monthly_letters insert(month, lang, body), update(body), delete; tag_ranges insert(tag_id, since, until), update(since, until), no id.
- Guard (013): identical to 011 except `old.source <> 'manual'` (source is not null and in ('sms','manual'), so same behaviour today; future sources read-only by default). Frozen list unchanged; worth_it not frozen, so SMS rows are editable only in category_override, note, fx_rate/fx_source and worth_it (also bounded by grants). INSERT path unchanged, so ingest() (source 'sms') and set_fx_rates are unaffected. Trigger kept.
- v_transactions (013, 015): explicit column list matches live t.* order (001 cols, then 004 source, description, fx_rate, fx_source, amount_egp, sms_id), then category_id..inherited_tag_ids, worth_it appended last. create or replace keeps grants and dependents (v_spending etc.). No drops, so no data loss. v_monthly_regret is security_invoker.
- Cairo: week_start isodow 6 = Saturday; future-week check and range dates use `at time zone 'Africa/Cairo'`; range until inclusive, edges tested at Cairo midnight.
- Existing live rows: only a nullable column and new tables are added; no new check on transactions.
- ingest(), pending_fx_dates, set_fx_rates are not touched by 013-015.

Design ruling (tag_ranges, one range per tag in design 125): **UI enforcement is acceptable; no DB unique(tag_id) needed.** The view handles many and overlapping ranges correctly (array_agg distinct), so extra rows never give a wrong tag result. The UI must read ranges as a list (not `.single()`), so a second row written by MCP or SQL does not break the screen.

Minor (optional, no send-back):
1. 013 checkins: there is no update grant on week_start, so a PostgREST upsert that includes week_start in the payload (merge-duplicates) is denied. The web task should insert, then update by week_start, or use ignoreDuplicates.
2. 014:16 `month = date_trunc('month', month)::date` goes through timestamptz (stable, session timezone). It gives the right result, but `extract(day from month) = 1` is simpler and immutable.
3. 013: worth_it can be set on any kind (salary, transfers). v_monthly_regret filters to charge/cash_expense, so totals are correct; the UI should offer the rating only on spending rows.
