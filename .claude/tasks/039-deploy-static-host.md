# 039 — Deploy web/ to a static URL

- **Role:** executor
- **Complexity:** normal   → model: sonnet (touches auth redirect settings)
- **Status:** blocked: owner step (deploy to a public host)
- **Depends on:** 024 (deploy the skeleton first; redeploy after the screens)
- **Can run in parallel with:** 025–038 (no shared files)
- **Supersedes:** 011-deploy-static-host

## Goal
`web/` served over HTTPS at a stable URL, with Supabase Auth's Site URL set to it.

## Decided by planner (confirm the host with the user before doing it)
Default host: Vercel static deploy of `web/` (no build command, output directory `web`). Any static host works; nothing in the app is host-specific.

## Acceptance criteria
- [ ] The production URL loads over HTTPS and login works there.
- [ ] Supabase Auth URL configuration: Site URL = production URL; Redirect URLs = production URL and `http://localhost:8000` only.
- [ ] Response headers carry `Content-Security-Policy` (or the meta CSP still applies) and `X-Frame-Options: DENY` or `frame-ancestors 'none'`, set in a host config file (for example `web/vercel.json`).
- [ ] Only `web/` is deployed (no `mac-sync/`, no `config.json`, no `report.html`).
- [ ] The URL is recorded in Result (no credentials).

## Out of scope
- Custom domain, CI, preview environments.

## Result
<!-- Filled by the agent when done. -->

Blocked by the manager on 2026-11-29: deploying to a public host is an owner step under the brief's park rules. The owner needs to pick the host (planner default: Vercel static, output dir `web`), deploy, set the Supabase Auth Site URL and Redirect URLs, add the CSP and frame-ancestors headers, and record the URL here.
