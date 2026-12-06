# 344 — Review foundation (scaffold, CSP, types, auth, query setup)

- **Role:** reviewer
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** done (approved, minor findings only)
- **Depends on:** 339, 343
- **Can run in parallel with:** 350, 351

## Goal
Security-focused review of tasks 338–343: CSP, auth flow, client boundary, secrets, CI and deploy.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/338-*.md to 343-*.md
- docs/ARCHITECTURE.md → Security

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 338–343 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: no secret or token in `web/`, CSP header matches the approved option, deploy still uploads only `web/`, PKCE flow unchanged.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Reviewer (opus), 2026-12-06. Verdict: **pass**. No critical or major findings. Task 355 (theme) files ignored.
Checks run in `web/`: typecheck pass, lint pass, `vitest run` 40 files / 700 tests pass.
Explicit checks:
- No secret in `web/`: only URL, publishable key and an empty Brandfetch ID (`src/config.ts`); grep for service_role / sb_secret / JWT found none.
- CSP matches the approved option (per-request nonce, task 339): `script-src 'self'`, `style-src 'self' 'nonce-…'`, never `'unsafe-inline'`, fails closed without a nonce. `/next.html` served directly gets the strict CSP. Old entry keeps `frame-ancestors 'none'`.
- Deploy still runs from `web/` only (`.github/workflows/deploy.yml`, `working-directory: web`). Vercel now serves only `dist/`, so `web/tests/` and the check scripts are no longer public.
- PKCE unchanged: `flowType: 'pkce'`, `shouldCreateUser: false`, same storage key as the old app. Only the supabase.ts file imports supabase-js (ESLint enforced).
Findings (all minor, no send-back):
1. minor, `web/middleware.ts:21`: the middleware builds its own Response, so the `vercel.json` `/(.*)` headers (X-Frame-Options, nosniff, Referrer-Policy) may be missing on `/next`. Referrer-Policy matters because `?code=` sits in the URL. Fix: run `curl -I <preview>/next` once. If they are missing, add the three headers to the middleware Response.
2. minor, `web/vercel.json:22` vs `web/src/services/csp.ts:13`: the strict CSP string is written twice and can drift. Fix: one Vitest test that checks the `/next.html` value in vercel.json equals `buildCsp(undefined)`.
3. minor, `web/src/services/authService.ts:15`: `emailRedirectTo` adds the pathname, unlike the old `api.js:8` (origin only). This is intended. Owner step still open: add `<site>/next` to the Supabase Auth redirect allow-list.
Not checked: live Vercel headers on a preview deploy; e2e (Playwright) not run.

Findings 1-2 fixed (executor): middleware Responses (200 and 502) now carry SECURITY_HEADERS from web/src/services/csp.ts; test web/src/services/csp.middleware.test.ts also checks vercel.json /next.html CSP equals buildCsp(undefined).
