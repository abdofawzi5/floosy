# 348 — Port subscription and review calculations

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 338, 340
- **Can run in parallel with:** 341, 342, 346, 347, 349

## Goal
Port the subscription and review calc modules to typed pure services.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/screens/sub-links-calc.js, sub-summary-calc.js, sub-watch-calc.js, sub-amount-suggest-calc.js, review-missing-calc.js, review-suggest-calc.js

## Acceptance criteria
- [ ] One file per old module under `src/services/` (`subLinksCalc.ts`, `subSummaryCalc.ts`, `subWatchCalc.ts`, `subAmountSuggestCalc.ts`, `reviewMissingCalc.ts`, `reviewSuggestCalc.ts`), typed with `src/types/domain.ts`.
- [ ] Same results as the old functions; amounts are never matched for subscription links (Decision 2026-12-02) and pre-2025 items stay skipped in review.
- [ ] No DOM, React or Supabase imports.
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (351).

## Result
Added six files in `web/src/services/`: subLinksCalc.ts, subSummaryCalc.ts, subWatchCalc.ts, subAmountSuggestCalc.ts, reviewMissingCalc.ts, reviewSuggestCalc.ts. Same logic as the old modules; the old `selfCheck` of sub-watch-calc is not ported (tests are 351).
- Imports `cairoDay` from `checkinCalc.ts` (349) and `cairoMonth` from `format.ts` (346); both existed when checked.
- Amounts: matchLinks still uses amount only to find a subscription's own last charge (as before); no link is ever assigned by amount there. `amountSuggestions` is ported as is (it only suggests, for owner review). REVIEW_FROM 2025-01-01 kept.
- Typed deviations: missing() returns a discriminated union (MissingGroup); null `currency` key in costs() becomes `''`; orphan pseudo rows carry `differs: false`.
- Checked: typecheck (no errors in my files; remaining errors are in chartCategoryCalc.ts and reportCalc.ts, other tasks), lint pass, test pass, build pass.

Fixed after 353: services now use domain.ts types (MonthlySummary, TagRange, Category/Transaction/Subscription picks); typecheck, services tests, eslint green.
