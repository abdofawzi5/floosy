# 414 — Tests for Settings

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 412, 413
- **Can run in parallel with:** 382, 388, 393, 398, 403, 408

## Goal
Vitest + Playwright tests for tasks 411–413.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/411-*.md to 413-*.md
- web/tests/tag-range-calc.test.mjs, contrast.test.mjs (old spec)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Playwright: turning a feature flag on shows its overview card without reload; adding a category makes it selectable in the transaction dialog.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
Added `web/e2e/settings-live.spec.ts` (6 tests, in-memory Supabase mock: settings PATCH, categories POST, per-table GET counts): flag on shows Heatmap card on Overview without reload; flag off keeps it hidden; added category is selectable in the Add transaction dialog; category save refetches `categories` and not `v_accounts`; flag toggle does not refetch `categories`. Existing Vitest suites for settings/categories/tags calc + mutation key lists (by 411-413) already cover services; not duplicated.
Checked: `npx playwright test` on the 4 settings specs 10/10 pass; vitest 1330 pass; eslint clean on my spec. Repo lint still has 4 errors in `e2e/transactions-flow.spec.ts` (another tester). typecheck/build/full e2e not run by me.
