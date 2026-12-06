# 375 — Playwright harness plus shell and login tests

- **Role:** tester
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 374
- **Can run in parallel with:** none

## Goal
Build the Playwright harness the later flow tests reuse, then test login and shell.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/372-*.md to 374-*.md

## Acceptance criteria
- [ ] Every test has `// Arrange`, `// Act`, `// Assert`, one scenario and exactly one `expect` (the ESLint rule from task 338 passes).
- [ ] No time-based waits anywhere; only `findBy…`, `waitFor` or Playwright auto-waiting locators.
- [ ] Fixtures are made up; no real SMS text, amounts, merchants or card numbers.
- [ ] `web/playwright.config.ts` runs against `vite preview` of `next.html`; `web/e2e/fixtures/` holds made-up Supabase responses; a helper mocks Supabase REST/Auth with `page.route` and seeds a fake signed-in session (no real project calls).
- [ ] Flows: signed-out → login page; send link → "check your email" (also for a 422 answer); signed-in → Overview route; nav to each route; AR switch sets `dir="rtl"`; dark switch applies the dark theme.
- [ ] Vitest tests for `uiStore` persistence and `useT` fallback.
- [ ] CI runs `npm --prefix web run e2e` with Chromium installed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Production code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
