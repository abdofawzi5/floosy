# 418 — Cutover: the React app becomes index.html

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (pending owner magic-link check after deploy)
- **Depends on:** 417
- **Can run in parallel with:** none

## Goal
Make the new app the only entry, so `/` serves React and the magic link lands in it.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/index.html, web/next.html, web/vite.config.ts, web/vercel.json

## Acceptance criteria
- [x] `web/index.html` is the React entry; `next.html` and the old entry are removed from the Vite inputs.
- [x] The CSP header from 339 applies to `/`; the old meta CSP is gone with the old file.
- [ ] Magic-link sign-in returns to `/` and signs in (checked on a Vercel preview or `vite preview` with the mocked harness, plus one real sign-in by the owner recorded in Result).
- [x] Old hash URLs (`#transactions?…`) still open the same screen.
- [x] Placeholder "Not migrated yet" route and its link to the old dashboard removed.
- [x] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [x] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Deleting old source files (419).

## Result
- `web/next.html` moved to `web/index.html` (old dashboard entry and its meta CSP gone); added the favicon-32 and apple-touch-icon links (Vite bundles them into `dist/assets/`). `vite.config.ts`: default single entry, no `rollupOptions.input`.
- `web/middleware.ts`: matcher `['/']`, fetches `/index.html`. `/index.html` itself is not matched (would loop) and gets the strict no-nonce CSP from `vercel.json` (fails closed: MUI styles blocked there; the magic link and all links use `/`). `vercel.json`: the strict CSP rule moved from `/next.html` to `/index.html`; the `frame-ancestors 'none'` rule now covers every path except `/` and `/index.html` (`/((?!index\\.html).+)`); the security-header rule on `/(.*)` is unchanged.
- Magic link: `authService.signIn` now sends `emailRedirectTo: location.origin`, exactly what the old dashboard (`web/api.js`) sent, so Supabase's allowed redirect list still matches. No Supabase config change. New unit test checks it.
- Removed `NotMigrated.tsx`, `oldDashboardHref` (+ its test) and the `notMigrated*`/`openOld` strings. `Shell.test.tsx` stubs pages with `PageHeader` + params text; the old-dashboard-link test became "an old hash URL passes its params to the same screen".
- Every e2e/harness path moved from `/next.html`/`/next` to `/` (`e2e/support/app.ts`, `e2e/fixtures/transactionsFlow.ts`, all specs, `playwright.config.ts`); `csp.spec.ts`/`route-walk.spec.ts` route `pathname === '/'` through the real middleware. `csp.middleware.test.ts` drift test reads the `/index.html` rule.
- Checked: `typecheck`, `lint`, `test` (1483 passed), `build`, `e2e` (199 passed, incl. login `?code=` return to `/#transactions?cat=1`, CSP at `/`, route walk). `dist/` holds `index.html` (React root + nonce placeholder) and `assets/`; no `next.html`. `vite dev` serves `/` (components.spec ran on it).
- **Pending owner check after deploy:** one real magic-link sign-in landing on `/`.
- Not done (out of scope): `docs/ARCHITECTURE.md` and `docs/design/mui-theme/DESIGN.md` still mention `next.html`; old dashboard files stay on disk for 419.
