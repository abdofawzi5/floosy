# 338 — Scaffold the React + Vite app beside the old dashboard

- **Role:** executor
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** done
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
- [x] `web/package.json` + lockfile with React, TypeScript, Vite, MUI (+ Emotion), Tailwind CSS, TanStack Query, Zustand, `@supabase/supabase-js`, Vitest, Testing Library, Playwright, ESLint; versions pinned by the lockfile.
- [x] Scripts exist: `dev`, `build`, `preview`, `typecheck` (`tsc --noEmit`), `lint`, `test` (`vitest run`), `e2e` (`playwright test`), `gen:types` (placeholder that task 340 fills).
- [x] `tsconfig.json` has `strict: true`; ESLint fails on `any`, on `dangerouslySetInnerHTML`, on importing `@supabase/supabase-js` outside `src/services/supabase.ts`, on more than one `expect` per test (vitest `max-expects: 1`) and on `waitForTimeout`/`setTimeout` in tests.
- [x] Folders `src/{pages,components,features,services,stores,types,i18n}` and `e2e/` exist; `next.html` mounts an empty `<App />` that renders "Floosy" through MUI `Typography`.
- [x] Vite builds both entries to `web/dist/`; the old dashboard in `vite preview` signs in and shows Overview exactly as with the python server (`.claude/launch.json` `web`).
- [x] Tailwind is wired so its preflight does not fight MUI `CssBaseline` (one documented choice: preflight off or CSS layers), noted in Result.
- [x] `web/vercel.json` gets `buildCommand`, `outputDirectory: dist`, and keeps all four existing headers.
- [x] `.github/workflows/deploy.yml` test job runs `npm ci`, `typecheck`, `lint`, `test`, `build` in `web/` in addition to the existing `node --test web/tests/` and Python steps; deploy still uploads only `web/`.
- [x] `web/node_modules/` and `web/dist/` are in `.gitignore`.
- [x] One sample Vitest test and one Playwright smoke spec (opens `next.html`, sees "Floosy") pass and follow the test rules.
- [x] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [x] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- The CSP for the React entry (task 339).
- Supabase types and client (340, 341).
- Any screen.

## Result
**Files**
- New in `web/`: `package.json` (`"type": "module"`, scripts dev/build/preview/typecheck/lint/test/e2e/gen:types), `package-lock.json`, `tsconfig.json` (strict, noUncheckedIndexedAccess), `vite.config.ts` (two inputs `index.html` + `next.html` to `dist/`, Vitest jsdom config), `eslint.config.js`, `playwright.config.ts`, `next.html`, `src/main.tsx`, `src/App.tsx`, `src/App.test.tsx`, `src/index.css`, `src/test-setup.ts`, `e2e/smoke.spec.ts`, `.gitkeep` in `src/{pages,components,features,services,stores,types,i18n}` and `e2e/fixtures/`.
- Changed: `web/vercel.json` (+`buildCommand: npm run build`, `outputDirectory: dist`; four headers unchanged), `.github/workflows/deploy.yml` (test job: `npm ci`, `typecheck`, `lint`, `npm test`, `build` in `web/`, before the existing node and Python steps; deploy job untouched, still deploys from `web/`), `.gitignore` (`web/node_modules/`, `web/dist/`, `web/test-results/`, `web/playwright-report/`).
- Old dashboard files not touched.

**Versions (pinned by lockfile):** react/react-dom 19.3.1, @mui/material 9.6.0, @emotion/react 11.14.0, @emotion/styled 11.14.1, tailwindcss + @tailwindcss/vite 4.3.5, @tanstack/react-query 5.108.6, zustand 5.1.0, @supabase/supabase-js 2.120.0, vite 8.4.1, @vitejs/plugin-react 6.3.1, typescript 6.0.3 (npm picked 6, not 7, because typescript-eslint 8.74 needs `<6.1`), vitest 5.1.2, jsdom 31, @testing-library/react 16.3.3 + dom 10.4.2 + jest-dom 8.0.0, @playwright/test 1.65.2, eslint 10.16.0, typescript-eslint 8.74.0, eslint-plugin-react-hooks 7.1.1, @vitest/eslint-plugin 1.6.28, eslint-plugin-playwright 2.12.2.

**Tailwind vs CssBaseline: CSS layers (preflight kept).** `src/index.css` declares `@layer theme, base, mui, components, utilities;` and `main.tsx` wraps the app in `<StyledEngineProvider enableCssLayer>`, so MUI (incl. `CssBaseline`) sits in the `mui` layer: it beats Tailwind preflight (`base`), and Tailwind utilities beat MUI. Tailwind scans only `src/` (`source(".")`). Tailwind never touches the old entry (only `index.css` imports it).

**ESLint rules (each checked with a throwaway bad file, all fired, files deleted):** `@typescript-eslint/no-explicit-any`; `no-restricted-syntax` on JSX `dangerouslySetInnerHTML`; `no-restricted-imports` on `@supabase/supabase-js` (off only for `src/services/supabase.ts`); `vitest/max-expects {max:1}` and `playwright/max-expects {max:1}`; `playwright/no-wait-for-timeout`; `setTimeout` calls banned in test/spec files. Old plain-JS files (`**/*.js`, `**/*.mjs`) are ignored by ESLint.

**Checks run**
- `npm --prefix web run typecheck` PASS · `run lint` PASS · `run test` PASS (1 test) · `run build` PASS · `run e2e` PASS (1 spec, chromium).
- `node --test web/tests/` PASS (410/410) with the new `"type": "module"`; the four `*.check.mjs` and `node web/icon-lib.js` self-checks pass.
- Parity of old dashboard (python `http.server` on `web/` vs `vite preview` of `dist/`), Playwright script outside the repo with a fake session and Supabase mocked by `page.route` (empty data): login screen screenshots byte-identical; signed-in Overview has identical text and visually identical screenshots; no console or CSP errors on either. Real magic-link sign-in with the owner account was not tried.

**Notes / left for later**
- Build warns: `node:assert` externalized for browser in `web/icon-lib.js` (its node-only self-check branch). Harmless, never runs in the browser; disappears when old files are deleted (task 419).
- `vite dev` serving the old `index.html` will likely hit its own meta CSP (`style-src 'self'`) because dev injects CSS through `<style>` tags. Not checked. Use `vite preview` or the python server for the old entry.
- `gen:types` is a placeholder that exits 1 until task 340.
- Emotion injects `<style>` tags at runtime; the React entry has no CSP yet (task 339).
- `npm install` skipped the `fsevents` install script (optional, macOS file watching only).
- CI does not run `e2e` yet (not in the criteria; it would need `npx playwright install` in CI).
