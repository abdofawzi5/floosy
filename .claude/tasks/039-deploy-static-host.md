# 039 — Deploy web/ to a static URL

- **Role:** executor
- **Complexity:** normal   → model: sonnet (touches auth redirect settings)
- **Status:** deployed 2026-11-30; owner step left: Supabase Auth URL configuration, then live login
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

Deployed by the manager on 2026-11-30 (owner asked; Vercel CLI 68.0.0, `vercel deploy --prod` from `web/`).
- Production URL: https://floosy-tau.vercel.app (Vercel project `floosy`)
- `web/vercel.json` sets `Content-Security-Policy: frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`; the meta CSP in `index.html` still applies. Checked with curl on the live URL.
- `web/.vercelignore` leaves out `tests/` and `*.check.mjs`. Live check: `tests/format.test.mjs` and `data.check.mjs` return 404; nothing outside `web/` was uploaded.
- Sign-in page loads with no console errors.
- Not done (owner): Supabase Auth > URL Configuration: Site URL = https://floosy-tau.vercel.app; Redirect URLs = that URL and `http://localhost:8000`. Then one live login there.
- 2026-11-30: owner set Supabase Auth URL configuration: Site URL = https://floosy-tau.vercel.app; Redirect URLs = https://floosy-tau.vercel.app and http://localhost:8000 (config reloaded 18:37 UTC). Live login on each origin not yet confirmed.
- 2026-12-01: CI/CD added (owner asked). `.github/workflows/deploy.yml`: every push and PR runs web, mac-sync and mcp-server tests; a push to `main` then runs `vercel deploy --prod` from `web/` (project `floosy`). Needs the `VERCEL_TOKEN` repository secret (owner creates it).
