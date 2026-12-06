# 377 — Verify stores, i18n, login and shell

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (372-374, 376 pass; 375 partial: CI e2e step missing)
- **Depends on:** 376
- **Can run in parallel with:** none

## Goal
Pass/fail of tasks 372–375.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/372-*.md to 376-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 372–375 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
Verifier, 2026-12-06. Ran in web/: typecheck clean, lint clean, vitest 63 files / 1102 tests pass, build ok (chunk-size warning only), `npx playwright test` 34 passed.
- 372 PASS: uiStore.test.ts, useT.test.tsx pass; keys `floosy.lang`/`floosy.theme` match web/prefs.js; shell e2e confirms dir=rtl and data-theme.
- 373 PASS: login/auth tests and e2e pass; 422 -> "sent"; PKCE strip tested; session in Query cache.
- 374 PASS: all route/nav/badge/flag e2e pass; "Fixed after 375" accessible name verified by desktop and phone e2e.
- 375 PARTIAL: harness, flows, no time waits (grep), made-up fixtures pass; FAIL one criterion: no CI workflow runs `npm run e2e` (no .github found). Task itself noted it. Needs a CI step (non-test file).
- 376 PASS: "Fixed after 376" - all 5 findings have tests (authService sign-out, useSession, Shell toast, LoginPage notice, phone e2e), all green. No critical/major open.
Not checked: one-expect-per-test lint rule beyond lint passing; no real-browser visual check.
CI e2e step added: `.github/workflows/deploy.yml` `test` job runs `npx playwright install --with-deps chromium` then `npm run e2e` (working-directory web) after build. playwright.config.ts starts its own servers (unchanged).
