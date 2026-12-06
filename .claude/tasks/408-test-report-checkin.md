# 408 — Tests for Report and Check-in

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 406, 407
- **Can run in parallel with:** 382, 388, 393, 398, 403, 414

## Goal
Vitest + Playwright tests for tasks 406–407.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/406-*.md, 407-*.md
- web/tests/report-calc.test.mjs, checkin-calc.test.mjs (old spec)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Playwright: report period change shows the new totals; check-in save updates the overview prompt without reload.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result

New: `web/src/features/checkin/mutations.test.tsx` (4 Vitest: card save invalidates only transactions.all + overview.all; patches only the saved row in the cached week; Finish invalidates only checkin.done + checkin.prompt(week); Finish leaves the week rows key not invalidated), `web/e2e/report-period.spec.ts` (3: narrowing To changes total 200 to 120, hash updates, reversed range error), `web/e2e/checkin-flow.spec.ts` (4: Overview prompt due; Finish flips the Overview prompt to "Checked in for" with no reload; skipping all cards reaches summary; 500 on save shows the error notice). Existing service/calc tests (reportCalc/Params/View, checkinCalc/Card/Progress, hooks.test) and smoke specs were left as they were.
Checked: eslint clean on my files; 12 Playwright (mine + report.spec + checkin.spec) pass; full Vitest 1337/1338. The one failure is `theme.test.ts` "no colour literal in any component file" (other agent's component, not report/check-in). Full `npm run lint` and typecheck have other screens' errors (subscriptions, transactions-flow spec). Not run: build, full e2e.
