# 349 — Port accounts, merchants, report, check-in, tag-range and edit calculations

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 338, 340
- **Can run in parallel with:** 341, 342, 346, 347, 348

## Goal
Port the remaining calc modules to typed pure services.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/accounts-calc.js, merchants-calc.js, report-calc.js, checkin-calc.js, tag-range-calc.js, web/dialogs/edit-calc.js

## Acceptance criteria
- [ ] One file per old module under `src/services/` (`accountsCalc.ts`, `merchantsCalc.ts`, `reportCalc.ts`, `checkinCalc.ts`, `tagRangeCalc.ts`, `editCalc.ts`), typed with `src/types/domain.ts`.
- [ ] `editCalc.ts` keeps the owner write rules the UI relies on (frozen fields on SMS rows, `bank_values` reset logic) exactly as the old module.
- [ ] Same results as the old functions; no DOM, React or Supabase imports.
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (351).

## Result
Added in `web/src/services/`: accountsCalc.ts, merchantsCalc.ts, reportCalc.ts, checkinCalc.ts, tagRangeCalc.ts, editCalc.ts. Imports 346/347 helpers (textSearch, dates, kinds, breakdownCalc).
Checked: tsc (no errors in these files), eslint on them, `npm run test` (11 pass), `npm run build` pass.
Differences: view columns are nullable, so null guards added (same results for non-null). `selfCheck` functions dropped (tests are 351). editCalc `bankRecord` rules unchanged (5 editable fields, never bank_values/amount/date/currency/merchant; no rate when empty). tagRangeCalc re-exports validDay/rangeError from dates.ts.

Fixed after 353: services now use domain.ts types (MonthlySummary, TagRange, Category/Transaction/Subscription picks); typecheck, services tests, eslint green.
