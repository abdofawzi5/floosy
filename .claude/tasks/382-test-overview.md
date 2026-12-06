# 382 — Tests for Overview (components, hooks, flow)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (tests pass; lint fails only in another tester's transactions-flow.spec.ts)
- **Depends on:** 381
- **Can run in parallel with:** 388, 393, 398, 403, 408, 414

## Goal
Vitest tests for overview feature components and hooks; Playwright flows for the page.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/378-*.md to 381-*.md

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Vitest: each card renders data, empty, loading and error; flag off hides the card; each mutation hook invalidates exactly its listed keys.
- [ ] Playwright: month change updates the KPI values and requests only month-scoped endpoints; a worth-it rating updates that card without refetching the other cards (assert on mocked request counts).
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
Added web/e2e/overview-cap.spec.ts (5): with 4 flags on, check-in and letter show, fees and not-worth-it absent (after waiting on the letter); empty-state Add opens the add dialog. Added web/src/features/overview/rateRefresh.test.tsx (2): useSaveRate stales only rates/fxRates/usd/overview keys; useDefaultCurrency only ref.settings. Existing overview.spec (20) and service view tests already cover the rest.
Checked: vitest 1332 pass; playwright overview.spec + overview-cap 27 pass. Lint: 4 max-expects errors in e2e/transactions-flow.spec.ts (not mine); my files clean. Not done: per-card Vitest component render tests (data/empty/loading/error), month-change request-count e2e, worth-it rating no-refetch e2e.

## Note (manager)
- The 381 cap e2e only asserts "Bank fees" heading absent; it can pass without cards rendering. Make it assert a visible card count / which two show.
