# 327 — Review: skip items older than 2025

- **Role:** executor
- **Complexity:** normal → model: sonnet
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
The owner said (2026-12-04): "don't ask me to review any data older than 2025". Review must not list anything whose latest activity is before 2025-01-01. Old data stays in the database; it only drops out of Review.

## Context (read only these)
- `web/screens/review-missing-calc.js` `missing()`: cases D, E, F, G
- `web/screens/review-missing.js` `loadSuggestions()`: card H candidate read
- `web/screens/sub-amount-suggest-calc.js` (H items: count, first/last)
- Case A already shows only recent merchants (view `v_review`, migration 025); leave it.

## Acceptance criteria
- [ ] One named constant for the cutoff (`'2025-01-01'`), defined once and used everywhere below.
- [ ] D, E and F drop rows whose `last_charge` is before the cutoff. Orphan links with no charge (F) still show, because they have no date and are not old data.
- [ ] G drops months before 2025-01.
- [ ] H only counts candidate charges on or after the cutoff (the read filters `occurred_at`), so an item whose charges are all older than 2025 does not appear, and the count and first/last cover 2025+ only.
- [ ] B (links with no website) is unchanged, because a link is not dated data.
- [ ] Tests (made-up data): a pre-2025 D row is hidden and a 2025 row is shown; G drops 2024 months; H ignores pre-2025 charges. Existing tests still pass.
- [ ] Tests pass: `node --test web/tests/`; `graphify update .` run.

## Out of scope
- Database, sync, MCP server, Subscriptions screen, Overview. No new UI.

## Result
Added `REVIEW_FROM = '2025-01-01'` in `web/screens/review-missing-calc.js`; D/E/F filtered by `last_charge` (undated orphans kept), G by month; `review-missing.js` H read adds `.gte('occurred_at', REVIEW_FROM + 'T00:00:00+02:00')` (Cairo midnight). B untouched. Tests added in `review-missing-calc.test.mjs` and `sub-amount-suggest.test.mjs`. `node --test web/tests/`: 403 pass, 0 fail. `graphify update .` run.
