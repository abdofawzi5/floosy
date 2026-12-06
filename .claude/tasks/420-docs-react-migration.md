# 420 — Update CLAUDE.md and ARCHITECTURE.md for the new web stack

- **Role:** executor
- **Complexity:** simple   → model: haiku (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 418
- **Can run in parallel with:** 419

## Goal
Make the docs describe the React app as it now is.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- CLAUDE.md (Commands, Code rules), docs/ARCHITECTURE.md (diagram, Components table, Main modules web insights row, Conventions Web and Tests, Security CSP line, Decisions)

## Acceptance criteria
- [ ] CLAUDE.md Commands: install `npm --prefix web ci`; test `npm --prefix web run test` and `npm --prefix web run e2e` replace `node --test web/tests/`; dev/build commands listed.
- [ ] ARCHITECTURE.md: diagram and table say React + Vite app in `web/` (built to `dist/`); Conventions Web describes `src/` layout, the update flow and the rendering rule (React text, never `dangerouslySetInnerHTML`); CSP line matches the approved style-src; Tests line lists Vitest/Playwright.
- [ ] Decision 2026-11-28 (no-build) marked superseded by 2026-12-06; one new dated decision line for the CSP style-src choice from 339.
- [ ] No real data in docs.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
