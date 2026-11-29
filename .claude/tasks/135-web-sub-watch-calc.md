# 135 — Web: pure subscription-watch logic

- **Role:** executor
- **Complexity:** normal   → model: sonnet (pure logic with edge cases)
- **Status:** done
- **Depends on:** 122 (approved)
- **Can run in parallel with:** 126–134, 147

## Goal
Write `web/screens/sub-watch-calc.js` (pure, `selfCheck()`): price rise, new recurring charge, stopped-then-returned, cancel candidates.

## Context (read only these)
- docs/design/subscription-watch/DESIGN.md
- supabase/migrations/001_schema.sql (subscriptions columns: previous_price, first_charge, last_charge, status, cycle)
- mac-sync/analyze.py `detect_subscriptions()` (how status is set)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Price rise from previous_price vs amount; new = first_charge within the design's window; returned = a gap > 1.5 cycles in the merchant's charge dates (input: list of dates) then a new charge.
- [ ] Cancel candidates per the design's rule; `worth_it` input optional.
- [ ] No DB change: works from `subscriptions` + charge dates of subscription merchants only. selfCheck covers monthly and yearly cycles.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- UI (136).

## Result
- Added `web/screens/sub-watch-calc.js`: `WATCH` constants, `returned(dates, cycle)`, `alerts(subs, datesById, today)`, `cancelCandidates(subs, datesById, today, worthIt, nameOf)`, `selfCheck()` (monthly + yearly, made-up data).
- Checked: `node --check` and `selfCheck()` pass.
- Shortcut: no price-change date column, so a price rise is dated by `last_charge` (design's "since" date). Exact date would need a column.
- Contract for 136: `worthIt` is a Set of ids rated "Not worth it", or null when flag `worth_it` is off; results carry ids, UI adds names/messages.
