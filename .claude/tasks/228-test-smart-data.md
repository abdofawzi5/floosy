# 228 — Test: smart-data picks

- **Role:** tester
- **Complexity:** normal   → model: sonnet (unit tests)
- **Status:** done
- **Depends on:** 225, 226, 227
- **Can run in parallel with:** none

## Goal
Extend and run tests for the built picks: 225 Review suggestions, 226 unusual spending lines, 227 steadier forecast. Edge cases: no data; one month only (226: under 2 months of history; 227: no last month); currency mix and pending USD rows (226, 227); Arabic and prefixed merchant ids, and a disabled category (225). Hidden rows never reach the calcs (views drop them), so they need no calc test.

## Context (read only these)
- web/tests/, mac-sync/tests/, .claude/tasks/225-*.md … 227-*.md, docs/design/smart-data/PROPOSAL.md (rules and examples of picks 1 to 3)

## Acceptance criteria
- [ ] Edge cases above covered for each pick, on made-up data only.
- [ ] The PROPOSAL worked examples are asserted exactly (225 the four merchant examples; 226 day 18 Eating out; 227 day 18 → 22,426.67 and day 4 → 20,160.00).
- [ ] Tests pass: `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests`
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Production code changes.

## Result
Tests added (no production code touched, no bugs found):
- web/tests/review-suggest-calc.test.mjs: the 4 PROPOSAL merchant examples asserted exactly together; SQ/SP/GOOGLE prefixes; Arabic prefixed id; empty/symbol-only ids; disabled category among known merchants ignored; unknown category id ignored.
- web/tests/unusual-calc.test.mjs: string amounts and USD rows with a rate (pending null left out); empty and no-category rows; exact 1.5x / exactly 1,000 extra boundaries. (Day-18 Eating out example, day<7, one month history, zero month, closed month, installments, cap and ties were already there.)
- web/tests/forecast-calc.test.mjs: day 7 uses this month; last month with 0 days; last day; no subs/zero amount/no date; USD rate vs pending USD. (Day 18 = 22,426.67 and day 4 = 20,160.00 already asserted.)
- web/tests/screens-smoke.test.mjs (render): Review suggestion line ("Suggested: like" + bdi name, picker preselected, none without a key, none for a disabled category, Assign writes the suggested category); Overview unusual line flag on/off (extra history read only when on), no history, failing history read, closed month has no forecast disclosure, current month shows "On pace" + disclosure panel table.
Checked: `node --test web/tests/` 202 pass, 0 fail (181 before). `python3 -I -m unittest discover mac-sync/tests` OK.
Not covered: Arabic render text of the new lines; changing the Review picker removing the suggestion line (fake DOM has no combobox select); migration 023 not applied so no SQL test.
