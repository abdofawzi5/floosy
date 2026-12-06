# 343 — Tests for the foundation (auth, client boundary, reference data, keys)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 341, 342
- **Can run in parallel with:** 350, 351

## Goal
Vitest tests for `authService`, `referenceData` helpers, `queryKeys` and the CSP/lint guards, with the Supabase boundary faked.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/341-react-supabase-auth.md, .claude/tasks/342-react-query-reference-data.md
- web/tests/ (old tests that cover data.js helpers, as behaviour spec)

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] Covers: `signIn` reports "sent" for success, for 422 and for `otp_disabled`; reports failure otherwise; `shouldCreateUser` is false.
- [ ] Covers each pure helper from 342 with at least one normal and one edge case (missing id, disabled item kept when selected, Arabic name fallback).
- [ ] Covers that two different months give two different overview keys and that the same inputs give equal keys.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code (report bugs in Result for the executor).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Done (tester). New files in `web/src/services/`: `authService.client.test.ts` (14: signIn sent/422/otp_disabled/500/throw, shouldCreateUser false; signOut; getSession; onAuthChange + unsubscribe; Supabase `db` faked with `vi.mock`), `flags.test.ts` (9 parseFlags cases), `queryKeys.test.ts` (8: different months differ, same equal, filters, group prefix, no duplicate keys), `referenceHelpers.more.test.ts` (28: every helper, Arabic fallback, disabled kept when selected, missing id). Existing 342 tests kept.
Check: typecheck pass, lint pass, build pass. `npm test`: my 59 new tests pass; 4 failures in other tasks' files (not mine, not fixed): `brandSearch.test.ts` (AbortError/TimeoutError mapping), `color.test.ts` (clear mid colour warning returns ["dark"]), `dates.test.ts` (`validDay("2026-13-01")` throws RangeError "Invalid time value" from `services/dates.ts:4` - production bug: should return false).
