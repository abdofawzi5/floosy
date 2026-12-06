# 430 — Faster CI and deploy

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** 431

## Goal
Owner: "the build takes too much time". Last main run (3a91be8): 3 min 32 s push-to-live. test job 2:55 (npm test 36 s, playwright install 27 s, e2e 76 s, build 1 s, typecheck 7 s, lint 7 s), then deploy 35 s (vercel builds again from source). Vite build itself is ~1 s.

## Context (read only these)
- .github/workflows/deploy.yml
- web/playwright.config.ts (e2e builds again inside webServer; workers default = 50% cores, so 2 on a GitHub runner)
- web/vite.config.ts (vitest config)

## Acceptance criteria
- [ ] Independent checks run as parallel jobs (e.g. `checks`: typecheck+lint+unit; `e2e`; `python`), and `deploy` needs all of them. Same checks as today, none dropped.
- [ ] Playwright browsers cached (actions/cache on ~/.cache/ms-playwright keyed by the installed @playwright/test version); on a cache hit only `npx playwright install-deps chromium` (or nothing) runs.
- [ ] e2e uses more workers on CI (e.g. `workers: process.env.CI ? 4 : undefined`) and stays green; no flakiness added (no retries hiding failures unless already there).
- [ ] npm cache on (setup-node `cache: npm`, `cache-dependency-path: web/package-lock.json`) if not already.
- [ ] Optional if safe: deploy with `vercel build --prod` + `vercel deploy --prebuilt --prod` only if it is clearly faster and the middleware still deploys; otherwise leave deploy as is and say why.
- [ ] Locally: `npm run e2e` passes with the new config. Result states expected time per job; real numbers come from the first CI run after push.
- [ ] Task file Status/Result updated; one WORKLOG entry.

## Result
- deploy.yml: jobs `checks` (typecheck, lint, unit, build), `e2e`, `python` run parallel; `deploy` needs all three. setup-node npm cache on. Playwright browsers cached by @playwright/test version; hit runs only `install-deps chromium`.
- playwright.config.ts: `workers: process.env.CI ? 4 : undefined`. Local `CI=1 npm run e2e`: 201 passed in 31 s (no retries added).
- Deploy left as is: `--prebuilt` needs `vercel pull` + `vercel build` (extra CLI steps, about the same time as the 35 s) and risks the middleware deploy. Not clearly faster.
- Expected (estimate, real numbers from first CI run): checks ~1 min, e2e ~1.5 min, python seconds, deploy 35 s, so push-to-live ~2.2 min.
