# 419 — Delete the old dashboard code and node tests

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 418
- **Can run in parallel with:** 420

## Goal
Remove the no-build dashboard now that nothing imports it.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/ (old files listed below)
- .github/workflows/deploy.yml
- .claude/launch.json (`web` entry)

## Acceptance criteria
- [ ] Deleted: `web/*.js` old modules (app, api, data, ui, dom, combobox, chart, …), `web/*.check.mjs`, `web/screens/`, `web/dialogs/`, `web/tests/`, `web/style.css`, `web/tabs.css`, `web/vendor/supabase.js`, and `web/vendor/lucide` if `AppIcon` no longer reads it.
- [ ] Kept: `web/tokens.css`, `web/fonts/`, favicons, `web/config` values now in `src/config.ts`.
- [ ] `grep -r` finds no import of a deleted file; `node --test web/tests/` step removed from CI.
- [ ] `.claude/launch.json` `web` entry runs `npm --prefix web run dev` (or preview) instead of the python server.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`, `npm --prefix web run e2e`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Docs (420).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Deleted (git rm): web/*.js old modules (kept eslint.config.js), *.check.mjs, screens/, dialogs/, tests/, style.css, tabs.css, vendor/supabase.js, web/.vercelignore (only listed deleted tests). Kept: tokens.css, fonts/, favicons, vendor/lucide (iconLib imports icons.json).
deploy.yml: removed `node --test web/tests/`; no other step referenced deleted files. web/vercel.json: permanent redirect /index.html -> /.
Fix beyond list: mcp-server/supa.py fallback read web/config.js; now reads web/src/config.ts (same regex works).
launch.json `web` entry still runs the python server; owner should switch it to `npm --prefix web run dev`. (Not edited: owner has uncommitted changes.)
Checked: typecheck, lint, test, build, e2e (199 pass), mac-sync and mcp-server unittests, graphify update.
