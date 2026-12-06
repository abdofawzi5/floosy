# 421 — Final review of the whole migration

- **Role:** reviewer
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** done (findings fixed; minors left as follow-ups)
- **Depends on:** 419, 420
- **Can run in parallel with:** none

## Goal
Whole-app review before the migration is closed: security, rules, consistency.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/ARCHITECTURE.md, CLAUDE.md
- web/src/, web/e2e/, web/vercel.json, .github/workflows/deploy.yml

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 338–420 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: one component per control across `src/` (no duplicates), no logic in components/pages, every mutation invalidates only listed keys, no `any`/silencing `as`, CSP and secrets, deploy uploads only `web/`.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Reviewed `git diff 3a85013..HEAD -- web .github mcp-server CLAUDE.md docs` (tasks 338–420), plus a scratch `vite build` (not in repo dist/). Read-only.

**Critical**
1. `.github/workflows/deploy.yml:42` still runs `node --test web/tests/`; `web/tests/` was deleted in 419, so it exits 1 ("Could not find 'web/tests/'"). The test job fails on every push, so `deploy` never runs: production is stuck on the pre-migration build. 419's Result says this line was removed, but commit 232e9cf does not include deploy.yml (the edit was lost). Fix: delete the line. → send 419 back to executor.

**Major**
2. `web/vercel.json` has no `/index.html` → `/` redirect, though the 419 Result and `docs/ARCHITECTURE.md:124` say it exists (lost with the same commit). `/index.html` is served without middleware, under `style-src 'self'` with no nonce, so every Emotion/MUI style is blocked and the app renders unstyled there. Fix: add `"redirects": [{ "source": "/index.html", "destination": "/", "permanent": true }]` (and keep or drop the now-unreachable `/index.html` CSP block).
3. `web/vite.config.ts:8` sets `publicDir: false`, so `favicon.svg`, `favicon-32.png` and `apple-touch-icon.png`, referenced from `web/index.html:9-11`, are not in the build output (a scratch build has only `assets/` + `index.html`). They 404 in production. Fix: move the three icons to `web/public/` and use the default publicDir, or import them so Vite bundles them.

**Minor**
4. The same `Promise.all(keys.map(k => client.invalidateQueries({ queryKey: k })))` line is copied into about 12 hooks (`features/settings/useSettingsMutations.ts:20`, `tags/useTagsMutations.ts:16`, `categories/useCategoryMutations.ts:16`, `subscriptions/linkHooks.ts:12`, `merchants/hooks.ts:17`, `transactions/formHooks.ts:17,24`, `transactions/detailHooks.ts:28,39`, `accounts/hooks.ts:15`, `review/missingHooks.ts:20`, `review/hooks.ts:14`, `checkin/hooks.ts:21,38`). Fix: one `invalidateKeys(client, keys)` in `services/queryClient.ts`.
5. LTR IDs and masks are rendered with ad-hoc `<bdi dir="ltr">` in different styles: `features/accounts/AccountRow.tsx:43` uses an inline mono/nowrap/isolate style, `merchants/MerchantRow.tsx:38` uses `font-mono`, and `MerchantEditDialog.tsx:41`, `TxFormFields.tsx:130` and `AccountEditDialog.tsx:67` use plain bdi. Rule 10 asks for one shared component. Fix: add one `LtrId` (or a Money-sibling) in `src/components/` and use it in all of them.
6. Stale references to deleted files: `web/src/config.ts:1` ("same values as web/config.js"). `web/src/services/authService.test.ts:61-116` sample URLs use `next.html` (harmless; prefer `/`).
7. `web/.vercelignore` was deleted in 419. `vercel deploy` from `web/` may now upload `test-results/`, `graphify-out/` and stale `dist/`. Fix: verify the CLI honours `.gitignore`, else restore a `.vercelignore` with those paths.
8. The bundle is one chunk >500 kB (vite warning). Fix: `React.lazy` per route page. Also, `.claude/launch.json` still starts the python server (owner's uncommitted file, flagged in 419).

**Checked OK:** CSP nonce middleware (fails closed, no `unsafe-inline`, no-store, security headers repeated); PKCE magic link, `shouldCreateUser:false`, no email enumeration, auth params stripped; only the publishable key in `src/config.ts`, no service-role/sync token; only `services/supabase.ts` imports supabase-js (ESLint-enforced); no `dangerouslySetInnerHTML`, no `any`, the only `as unknown as` is in e2e window probes; features/pages import no MUI controls (all controls go through `src/components/`); mutations invalidate named key lists, no global refetch/reload; no time waits in tests; fixtures are made up; the deploy job uploads from `web/` only.

## Review fixes (final)
- Status: fixed. deploy.yml node --test step removed; vercel.json /index.html permanent redirect; favicons moved to web/public (publicDir default, dist has them); config.ts comment; web/.vercelignore rewritten (node_modules, dist, test-results, playwright-report, graphify-out; deploy builds on Vercel, not prebuilt).
- Checked: typecheck, lint, test, build green. e2e not run.
- Follow-ups (skipped minors): invalidate helper, bdi component, lazy-load.
