# 418 — Cutover: the React app becomes index.html

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 417
- **Can run in parallel with:** none

## Goal
Make the new app the only entry, so `/` serves React and the magic link lands in it.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/index.html, web/next.html, web/vite.config.ts, web/vercel.json

## Acceptance criteria
- [ ] `web/index.html` is the React entry; `next.html` and the old entry are removed from the Vite inputs.
- [ ] The CSP header from 339 applies to `/`; the old meta CSP is gone with the old file.
- [ ] Magic-link sign-in returns to `/` and signs in (checked on a Vercel preview or `vite preview` with the mocked harness, plus one real sign-in by the owner recorded in Result).
- [ ] Old hash URLs (`#transactions?…`) still open the same screen.
- [ ] Placeholder "Not migrated yet" route and its link to the old dashboard removed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Deleting old source files (419).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
