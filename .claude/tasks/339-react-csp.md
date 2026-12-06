# 339 — CSP for the React app (MUI style injection) — per-request nonce

- **Role:** executor
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** done (awaiting test/review/verify)
- **Depends on:** 338
- **Can run in parallel with:** 340

## Goal
Keep the strict CSP for the new app. MUI/Emotion inject `<style>` elements, which `style-src 'self'` blocks. **Owner decision (2026-12-06): per-request nonce.** Vercel middleware makes a fresh nonce per request, puts it in the `Content-Security-Policy` header and into the served HTML; the Emotion cache (and MUI) use it for every `<style>` tag.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/index.html line 6 (current CSP meta)
- web/vercel.json
- docs/ARCHITECTURE.md → Security, Conventions (rendering rule, CSP)
- .claude/skills/code-quality/SKILL.md §5 Security, §7

## Acceptance criteria
- [ ] Vercel middleware (`web/middleware.ts`, Edge runtime, no Next.js) creates a new cryptographically random nonce (≥128 bits, `crypto.getRandomValues`, base64) on every HTML request; never reused or cached.
- [ ] The HTML response carries the nonce in a `<meta name="csp-nonce">` (or equivalent placeholder replaced by the middleware) and is sent with `Cache-Control: no-store` so a cached page never holds an old nonce. Static assets (JS, CSS, fonts) stay cacheable.
- [ ] The Emotion cache is created once with that nonce (`createCache({ key, nonce })` passed to `CacheProvider`, also for the RTL cache); MUI renders fully styled with no CSP violation.
- [ ] The header for the new entry is: `default-src 'self'`, `script-src 'self'` (no inline, no eval, no nonce needed for scripts), `style-src 'self' 'nonce-<value>'` (no `'unsafe-inline'`), `connect-src 'self' https://samakrgrdarewmzlondm.supabase.co https://api.brandfetch.io`, `img-src 'self' data:`, `font-src 'self'`, `frame-ancestors 'none'`.
- [ ] A missing or failed nonce fails closed (strict CSP without a nonce), never falls back to `'unsafe-inline'`.
- [ ] Inline `style=` attributes are not used (the nonce does not cover them); MUI `sx`/styled output goes through Emotion `<style>` tags only.
- [ ] The old `index.html` keeps its own meta CSP unchanged until cutover (418).
- [ ] The Vite dev server still works (dev-only relaxations, if any, never reach `dist/`).
- [ ] Vitest: the nonce helper returns a different value on each call and the header builder puts that value in `style-src` (one `expect` per test).
- [ ] Playwright on a preview deployment (or a local run of the middleware) fails if the page logs a CSP violation, and checks two loads get different nonces.
- [ ] `docs/ARCHITECTURE.md` → Security notes the nonce CSP and where the middleware lives.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Any change to `connect-src` hosts.
- Screens and components.

## Result
Files:
- `web/middleware.ts` (new): Vercel Routing Middleware, matcher `/next`. Fetches `/next.html` (forwards the cookie for protected previews), replaces `__CSP_NONCE__` with a fresh nonce, sends `Content-Security-Policy`, `Cache-Control: no-store`. Upstream not ok -> 502. Nonce failure -> strict CSP without nonce.
- `web/src/services/csp.ts` (new): `createNonce()` (16 bytes `crypto.getRandomValues`, base64), `buildCsp(nonce?)`, `NONCE_PLACEHOLDER`.
- `web/src/services/styleCache.ts` (new): `readNonce(document)` (ignores placeholder), `createStyleCache(nonce)` = `createCache({ key: 'mui', nonce })` + the same `@layer mui` wrapping MUI's `StyledEngineProvider enableCssLayer` does (that provider builds its own cache and takes no nonce, see `node_modules/@mui/styled-engine/StyledEngineProvider/StyledEngineProvider.mjs`).
- `web/src/main.tsx`: `StyledEngineProvider` replaced by `CacheProvider value={createStyleCache(readNonce(document))}`.
- `web/next.html`: `<meta name="csp-nonce" content="__CSP_NONCE__">`.
- `web/vercel.json`: `frame-ancestors` header no longer on paths starting with `next` (the middleware sends the full policy; avoids a second CSP header). `/next.html` served directly gets the strict CSP without a nonce (fails closed). Other headers unchanged; static assets keep default caching.
- `web/tsconfig.json`: include `middleware.ts`.
- `web/package.json` / lock: added `@emotion/cache@^11.14.0` (was only transitive; one `npm install`).
- Tests: `web/src/services/csp.test.ts`, `web/src/services/styleCache.test.ts`, `web/e2e/csp.spec.ts` (runs the real middleware locally via `page.route('**/next')` against the vite preview; fails on any CSP console/`securitypolicyviolation` message and waits for MUI's 34px h4 so blocked styles time out; checks two loads get different nonces).
- `docs/ARCHITECTURE.md` -> Security: nonce CSP note.

Checked: typecheck, lint, test (6 passed), build, `npx playwright test` (3 passed). Negative check: forcing the cache nonce to `undefined` makes the CSP e2e fail. `vite` dev serves `next.html` and `main.tsx` fine (no CSP in dev; placeholder -> no nonce). Old `index.html` untouched.

Deviations / left:
- Runtime: current Vercel docs (routing-middleware/js-reference, fetched 2026-12-06) say the `middleware.ts` convention defaults to Node.js and `config.runtime` only lists `nodejs`. So no `runtime: 'edge'` is set; the code uses only Web APIs (`fetch`, `crypto.getRandomValues`, `btoa`), so it runs on either.
- No RTL cache exists yet; the i18n/RTL task must build it via `createStyleCache` (comment in the file says so).
- Not verified on a real Vercel preview deployment (no Vercel CLI here). Verify after deploy: `/next` returns the nonce header + `no-store`, and the sub-request to `/next.html` works with deployment protection on.
- The app URL for the new entry on Vercel is `/next` (not `/next.html`, which is fail-closed unstyled).
- `script-src 'self'` only; `base-uri` / `object-src` not set (not in the criteria; `object-src` falls back to `default-src`).
