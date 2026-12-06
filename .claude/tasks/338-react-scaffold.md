# 338 — Scaffold the React + Vite app beside the old dashboard

- **Role:** executor
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
Add the new toolchain inside `web/` with two Vite entries: the old `index.html` keeps working unchanged and the new React app is built from `next.html`. CI and the Vercel build run the new scripts.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/index.html, web/app.js (old entry; do not change behaviour)
- web/vercel.json, .github/workflows/deploy.yml
- docs/ARCHITECTURE.md → Conventions (Web), Decisions 2026-12-06
- .claude/skills/code-quality/SKILL.md §5, §8

## Acceptance criteria
- [ ] `web/package.json` + lockfile with React, TypeScript, Vite, MUI (+ Emotion), Tailwind CSS, TanStack Query, Zustand, `@supabase/supabase-js`, Vitest, Testing Library, Playwright, ESLint; versions pinned by the lockfile.
- [ ] Scripts exist: `dev`, `build`, `preview`, `typecheck` (`tsc --noEmit`), `lint`, `test` (`vitest run`), `e2e` (`playwright test`), `gen:types` (placeholder that task 340 fills).
- [ ] `tsconfig.json` has `strict: true`; ESLint fails on `any`, on `dangerouslySetInnerHTML`, on importing `@supabase/supabase-js` outside `src/services/supabase.ts`, on more than one `expect` per test (vitest `max-expects: 1`) and on `waitForTimeout`/`setTimeout` in tests.
- [ ] Folders `src/{pages,components,features,services,stores,types,i18n}` and `e2e/` exist; `next.html` mounts an empty `<App />` that renders "Floosy" through MUI `Typography`.
- [ ] Vite builds both entries to `web/dist/`; the old dashboard in `vite preview` signs in and shows Overview exactly as with the python server (`.claude/launch.json` `web`).
- [ ] Tailwind is wired so its preflight does not fight MUI `CssBaseline` (one documented choice: preflight off or CSS layers), noted in Result.
- [ ] `web/vercel.json` gets `buildCommand`, `outputDirectory: dist`, and keeps all four existing headers.
- [ ] `.github/workflows/deploy.yml` test job runs `npm ci`, `typecheck`, `lint`, `test`, `build` in `web/` in addition to the existing `node --test web/tests/` and Python steps; deploy still uploads only `web/`.
- [ ] `web/node_modules/` and `web/dist/` are in `.gitignore`.
- [ ] One sample Vitest test and one Playwright smoke spec (opens `next.html`, sees "Floosy") pass and follow the test rules.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- The CSP for the React entry (task 339).
- Supabase types and client (340, 341).
- Any screen.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
