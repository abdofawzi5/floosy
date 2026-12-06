# 393 — Tests for Review (components, hooks, flow)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (tester)
- **Depends on:** 392
- **Can run in parallel with:** 382, 388, 398, 403, 408, 414

## Goal
Vitest + Playwright tests for tasks 391–392.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/391-*.md, 392-*.md
- web/tests/review-*.test.mjs, sub-amount-suggest.test.mjs (old spec)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Playwright: categorise one review item → it leaves the list and the badge count drops, other cards are not refetched (mocked request counts).
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
Added `web/e2e/review-flow.spec.ts` (11 tests) and `web/e2e/fixtures/reviewFlow.ts`. Existing vitest (reviewCalc, reviewBadge, hooks ASSIGN_KEYS, missingHooks keys, reviewMissingView, calc tests) already cover units; not duplicated.
Covered: pre-2025 merchant not listed; nav badge = visible count (2, old excluded); Assign removes row, badge drops 2->1, writes only `{category_id}` to merchants; review list reads grow after Assign; card H query (suggestions) not refetched after Assign; card H via own route keyed on `subscription_link_source=eq.auto` (shown, wrong-price app absent, absent when none, Confirm writes link id + manual source to transactions).
Result: review-flow + review specs 42 pass (repeat x2). vitest 1343 (1 transient fail in one run, clean on rerun, not review). Lint: only 4 max-expects errors in other agent's `transactions-flow.spec.ts`; mine clean.
Limit: the missing-cards query (`review.missing`) shares its fetch with the badge, so its non-refetch cannot be told apart in e2e; key lists are covered by missingHooks.test.
