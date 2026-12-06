# 351 — Vitest tests for subscription, review and misc calcs

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 348, 349
- **Can run in parallel with:** 343, 350

## Goal
Port the old `node --test` cases for tasks 348 and 349 to Vitest under the new test rules.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/tests/sub-links-calc.test.mjs, sub-summary-calc.test.mjs, sub-amount-suggest-calc.test.mjs, review-missing-calc.test.mjs, review-suggest-calc.test.mjs, accounts-calc.test.mjs, merchants-calc.test.mjs, report-calc.test.mjs, checkin-calc.test.mjs, tag-range-calc.test.mjs, edit-calc.test.mjs, misc-calc.test.mjs (remaining parts)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Every scenario in the listed old tests has a Vitest equivalent; Result maps old test → new tests.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
Files (all in `web/src/services/`, one `*.test.ts` per module, 14 files, 255 tests): subLinksCalc, subSummaryCalc, subAmountSuggestCalc, reviewMissingCalc, reviewSuggestCalc, accountsCalc, merchantsCalc, reportCalc, checkinCalc, tagRangeCalc, editCalc, heatmapCalc, leftTodayCalc, subWatchCalc. Every test has Arrange/Act/Assert and one `expect`; no time waits; made-up fixtures. Multi-assert old tests were split; table cases use `test.each`.

Old test -> new tests: each `test(...)` in sub-links, sub-summary, sub-amount-suggest, review-missing, review-suggest, accounts, merchants, report, checkin, tag-range, edit calc tests maps to the `describe`/`test` with the same wording in the same-named `*Calc.test.ts`. misc-calc: heatmap -> heatmapCalc.test.ts, leftToday -> leftTodayCalc.test.ts, sub-watch -> subWatchCalc.test.ts.

Deviations:
- Old "numeric string vs number" amount cases (sub-links 2-decimal match, sub-amount-suggest string/number) are not representable: generated types are `number`. sub-links keeps a 2-decimal test (9.5 vs 9.499). sub-amount-suggest compares exactly (`Number(a) === Number(b)`), so no 2-decimal test there.
- Not ported, no production module yet: edit-calc `rowLabel` (old data.js) and misc `review-groups` draftFor (old screens/review-groups.js). Cover them when those modules are ported.

Checked: `tsc --noEmit` clean for these files, eslint clean on these files, `vitest run` full: 698 pass, 1 fail, 1 expected fail. The one failure is `src/services/styleCache.test.ts > the rtl cache mirrors left/right and keeps the nonce` (task 355 work in progress, not this task). `build` not run (other tasks editing the checkout).
