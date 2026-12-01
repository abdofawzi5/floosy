# 256 — Show the year on older day headers

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
Transactions day headers ("Sun 22 Feb") have no year. With a merchant filter the list spans years, so dates are ambiguous. Add the year when the day is not in the current (Cairo) year.

## Context (read only these)
- `web/format.js` → `dayLabel()` (around line 40). Its only caller is `web/screens/transactions.js:130`.
- `web/tests/` (add a test next to existing `format.js` tests, if any; otherwise a new `web/tests/day-label.test.js`)

## Acceptance criteria
- [ ] Day in the current Cairo year: unchanged (`Sun 22 Feb`; Today/Yesterday still work).
- [ ] Day in another year: includes the year, e.g. `Sat 9 Aug 2025` (Arabic too, same code path).
- [ ] Current year comes from `cairoToday()`, not the local clock.
- [ ] A small test covers both cases.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Other date formats (check-in, cash check, heatmap).

## Result
- Files changed: `web/format.js` (`dayLabel()` adds `year: 'numeric'` via spread when `day.slice(0,4) !== today.slice(0,4)`, where `today` is `cairoToday()`); `web/tests/format.test.mjs` (new test `dayLabel adds the year only outside the Cairo current year`).
- Checked: `node --test web/tests/` → 250 pass, 0 fail. Current-year day has no year; a 2001 day has the year (EN and AR).
- Note: the task's example `Sat 9 Aug 2025` is wrong (9 Aug 2025 is a Saturday). The test uses a 2001 date and a regex, so it does not hardcode the weekday. en-GB output has a comma after the weekday (`Thu, 9 Aug 2001`), which is unchanged existing behaviour.
- Not committed (per instruction).
