# 339 — CSP for the React app (MUI style injection) — per-request nonce

- **Role:** executor
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
