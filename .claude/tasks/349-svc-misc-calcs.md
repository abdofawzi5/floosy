# 349 — Port accounts, merchants, report, check-in, tag-range and edit calculations

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
