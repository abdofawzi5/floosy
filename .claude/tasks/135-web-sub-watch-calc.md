# 135 — Web: pure subscription-watch logic

- **Role:** executor
- **Complexity:** normal   → model: sonnet (pure logic with edge cases)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
