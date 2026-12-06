# 422 — Final verification of the migration (owner rules)

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 421
- **Can run in parallel with:** none

## Goal
Check the owner's rules hold for the finished app and that production works.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/338-*.md to 421-*.md (Results only)

## Acceptance criteria
- [ ] Owner rules each marked pass/fail with evidence: Material via MUI; Tailwind for responsiveness; Zustand for UI state; TanStack Query, one key per card; update = backend call then only changed cards re-render (e2e from 417); SOLID components with own rules; pages/components/services structure; logic only in services; generated Supabase types; Vitest for services and components; Playwright for flows; every test AAA, one scenario, one expect; no time-based waits.
- [ ] CI is green on `main` and the Vercel production deploy serves the React app; owner sign-in works on production (recorded by the owner).
- [ ] All tasks 338–421 are `done` or explicitly closed with a reason.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
