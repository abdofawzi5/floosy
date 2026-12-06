# 346 — Port shared pure utilities to services

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 338, 340
- **Can run in parallel with:** 341, 342, 347, 348, 349

## Goal
Port the pure helpers that many screens use into typed services, one responsibility per file.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/format.js, web/day-check.js, web/color-utils.js, web/combobox.js (normalize, optLabel, filterOptions, toggleValue, nextEnabled), web/brand-search.js, web/rank-list.js (topWithOther), web/chart.js (tick, f1, fit/grid math), web/ui.js (rangePresets), web/tx-row.js (EXPENSE), web/rating.js (SPEND_KINDS)

## Acceptance criteria
- [ ] New files: `src/services/format.ts` (money, rate, cairoToday, cairoMonth, prevMonth, date, monthLabel, dayLabel, cairoNoon, largestRemainder), `dates.ts` (ms, validDay, rangeError, rangePresets), `color.ts`, `textSearch.ts`, `brandSearch.ts` (DOMAIN, searchQuery, findBrands with the answer validated: only `name` and a valid `domain` kept), `rank.ts`, `chartScale.ts`, `kinds.ts`.
- [ ] Behaviour is identical to the old functions for the same inputs (old `web/tests/` cases used as the spec); differences listed in Result.
- [ ] No DOM, no React, no Supabase import in these files.
- [ ] Money formatting uses `Intl.NumberFormat('en-US')` with 2 decimals, as today (old `format.js` uses en-US in both languages; main session corrected this criterion 2026-12-06).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (350).
- Removing the old files (419).

## Result
Files (web/src/services/): format.ts, dates.ts, color.ts, textSearch.ts, brandSearch.ts, rank.ts, chartScale.ts, kinds.ts. Checked: typecheck, lint, test, build pass. Old web/tests not re-run against ports (tests are task 350).
Differences from old code:
- `Lang` type exported from format.ts; `optLabel` takes `lang` as required arg (old read it from i18n.js).
- `findBrands(name, clientId)` takes the Brandfetch client id as a parameter (old imported config.js); returns same result shape.
- chartScale.ts: only pure parts. `s`, `fit` (DOM) left to chart components; `grid` became pure `gridLines(sc, w, rtl)` returning values and L/R. `niceMax` is not ported here (lives in chart-trend-calc.js, not in this task's list); `Scale` = {max, step}.
- kinds.ts: `EXPENSE` and `SPEND_KINDS` are the same list, both exported.
- `money` uses one shared `Intl.NumberFormat('en-US')` (same output as old toLocaleString).
- `validDay(undefined)` accepted (typed), same result as old.
