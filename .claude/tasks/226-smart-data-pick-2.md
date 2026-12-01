# 226 — Build: Unusual spending lines + migration 023 flag (smart-data pick 2)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (feature inside one module plus a one-function migration; it replaces only `valid_features`, with no grant, RLS, ingest() or token change, so not security-sensitive)
- **Status:** done
- **Depends on:** 224 (approved 2026-12-01), 225, 227 (shares `web/data.js` with 225 and `web/screens/overview.js` with 227)
- **Can run in parallel with:** none

## Goal
Behind the new flag `unusual_spend` ("Unusual spending"), show up to 2 lines in Overview "Needs a look" when a category is well above its usual level for this point in the month: at least 1.5× the median of the same point in the 3 months before, at least EGP 1,000.00 more, from day 7.

## Context (read only these)
- docs/design/smart-data/PROPOSAL.md: "Pick 2" section, the approval line, and "Validation results" B; prototype view "Overview" (flag on/off, day 18 / day 4 / closed)
- docs/design/redesign/DESIGN.md "Overview" section
- supabase/migrations/012_feature_flags.sql (`valid_features`); web/data.js `FLAGS`; web/screens/overview.js ("Needs a look"); web/screens/sub-watch-calc.js (`WATCH` constants style)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] New `supabase/migrations/023_unusual_spend_flag.sql` only does `create or replace function public.valid_features` with the 012 key list plus `unusual_spend`. Grants and revokes stay as in 012. It has a header in the 012 style and a self-check comment: old keys pass, `unusual_spend` passes, an unknown key fails. **Do not apply it.** The manager applies it after review 229, with the owner's go-ahead.
- [ ] `FLAGS.unusual_spend` with EN/AR name and description ("Points out categories that are well above their usual level for this point in the month. Needs 2 months of history."). Settings > Features shows the switch.
- [ ] `web/screens/unusual-calc.js` exports `UNUSUAL` (`{ ratio: 1.5, minExtra: 1000, fromDay: 7, months: 3, maxLines: 2 }`) and `unusualLines(rows, month, day, categories)` → `[{category_id, cur, usual, day, closed}]`. It is pure, with a self-check and tests on made-up rows: the PROPOSAL example; day < 7; one month of history; a zero month inside the 3; a closed month (whole months); a pending USD row (`spend_amount` null) left out; installment-type and `uncategorised` skipped; the 2-line cap; ties.
- [ ] Overview reads `v_spending` (`occurred_at, category_id, spend_amount`, month−3 to month end) only when the flag is on. The lines come after the existing "Needs a look" rows, with at most 3 rows in total. Each is a `listRow`: lead `ico('up')`; title "<Category> is higher than usual" ("was higher than usual" for a closed month); meta "<money> so far · usually about <money> by day <D>" ("<money> · usually about <money> a month" for a closed month); a tap goes to `#transactions?category=<id>&month=<month>` (amended by manager 2026-12-01: transactions.js reads `params.category`).
- [ ] Copy in EN and AR; amounts via `moneyNode`; neutral icon colour (no red, no warning colour); one accessible name per row that includes both amounts.
- [ ] Flag off, or a failed extra read: no lines, and Overview keeps working (no error shown).
- [ ] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Applying the migration, insight-card placement, merchant-level alerts, picks 1 and 3, backlog items.

## Result
Files: supabase/migrations/023_unusual_spend_flag.sql (new, NOT applied), web/screens/unusual-calc.js (new), web/tests/unusual-calc.test.mjs (new, 7 tests), web/data.js (FLAGS.unusual_spend), web/screens/overview.js (extra flag-gated v_spending read, lines in "Needs a look", EN/AR copy).
Checked: `node --test web/tests/` 181 pass; Python unittest green; `node --check` on overview.js.
Notes: (1) Tap goes to `#transactions?category=<id>&month=<month>`, not `cat=`, because transactions.js reads `params.category`. (2) `unusualLines` has an optional 5th arg `closed` (a finished month compares whole months). (3) Failed read or throw in the calc gives no lines. (4) Not checked in a browser (no live session). (5) Migration must be applied before the switch can be saved.
