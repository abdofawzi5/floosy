# 011 — Deploy web/ to a static URL

- **Role:** executor
- **Complexity:** normal   → model: sonnet (touches auth redirect settings)
- **Status:** superseded by 039 (2026-11-28; planned against the old design 004, re-planned against the approved 013/014 design)
- **Depends on:** 005 (can deploy the skeleton first; redeploy after 006–009)
- **Can run in parallel with:** 006, 007, 008, 009, 010 (no shared files)

## Goal
`web/` served over HTTPS at a stable URL, with Supabase Auth's Site URL set to it.

## Decided by planner (confirm host with user before doing it)
Default host: Vercel static deploy of `web/` (no build command, output dir `web`). Any static host works; nothing in the app is host-specific.

## Acceptance criteria
- [ ] Production URL loads over HTTPS; login works there.
- [ ] Supabase Auth → URL configuration: Site URL = production URL; Redirect URLs = production URL and `http://localhost:8000` only (magic-link login).
- [ ] Response headers include `Content-Security-Policy` or the meta CSP still applies; `X-Frame-Options: DENY` (or `frame-ancestors 'none'`) set via host config file if the host supports it (e.g. `web/vercel.json`).
- [ ] Only `web/` contents deployed (no `mac-sync/`, no `config.json`).
- [ ] URL recorded in Result (URL is fine; no credentials).

## Out of scope
- Custom domain, CI, preview environments.

## Result
<!-- Filled by the agent when done. -->
