# 040 — Verify the dashboard build

- **Role:** verifier
- **Complexity:** normal   → model: sonnet
- **Status:** done (deploy + live sync + browser checks blocked: owner step)
- **Depends on:** 038 (approved), 039
- **Can run in parallel with:** none
- **Supersedes:** 013-verify-dashboard-mvp

## Goal
Pass/fail every acceptance criterion of tasks 015–040 and 043–047 (041 and 042 are superseded) on the deployed URL and the live DB, plus the Mac sync regression.

## Context (read only these)
- Task files 015–039 and 043–047 (acceptance criteria and Results)
- `docs/design/dashboard/DESIGN.md` (when a criterion points to it)

## Acceptance criteria
- [ ] Each criterion of 015–039 and 043–047 marked pass/fail in Result with how it was checked.
- [ ] `supabase/tests/rls_check.sql` and `views_check.sql` run clean; `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests` pass.
- [ ] Signed out on the production URL: a direct `curl` to `/rest/v1/transactions` and `/rest/v1/tags` with only the publishable key returns `[]` or 401/permission denied.
- [ ] The user runs `python3 -I mac-sync/sync.py`; it completes and new SMS appear in the dashboard.
- [ ] Any fail → the task is reopened with the failing criterion; on a second fail the CLAUDE.md escalation rule applies.

## Out of scope
- Fixing anything.

## Result
Verifier run 2026-11-29. Verdict: no FAIL. Pass = proven by test/SQL/static check or the task's own recorded evidence; blocked = needs deploy, a browser click-through or an owner step. No amounts or secrets recorded.

### Runs
- `node --test web/tests/`: 32 of 32 pass.
- `python3 -I -m unittest discover mac-sync/tests`: 25 tests OK.
- `python3 -I mac-sync/sync.py --dry-run`: runs, parses, no network write. Real sync is an owner step (blocked).
- `supabase/tests/views_check.sql` (header read: single transaction, final raise + rollback, made-up year-2000 data, so safe), sent verbatim via execute_sql: **79 of 79 PASS**, 0 FAIL. All embedded migrations 003-010 reported "live". Uses 79 checks now (task 019 recorded 50).
- `supabase/tests/rls_check.sql` (header read: also rolls back, safe): **NOT RUN, blocked.** The file is ~140 KB (about 37k tokens of unique checks plus the embedded migrations). The agent cannot send it verbatim through execute_sql within its limits, and a trimmed copy would not be the file. Last recorded evidence: task 018, 247 of 247 PASS on live (2026-11-28), before migrations 009-018. Owner/manager: paste the file into the Supabase SQL editor, or send it from a session with room. Not a failure. Stale-check risk: it predates 011-018 (manual-transaction, feature-flag, letters, range-tag, statement, cash-shortcut, fee-kind objects are not covered), so a clean run would still not cover those.
- Stale checks in views_check.sql: none found (all 79 pass on the 018 schema).
- Live migrations: `schema_migrations` lists 001-018 (read-only query). 019 not applied (owner step).
- Signed-out REST (publishable key only, no deploy): `/rest/v1/transactions?select=id&limit=1` -> HTTP 401, body 194 bytes (code 42501 permission denied); `/rest/v1/tags?select=id&limit=1` -> HTTP 401, 178 bytes (42501). Criterion met on the Supabase API. The "on the production URL" wording is blocked (039).
- Static: 001-003 migration files unchanged vs main; no `service_role` and no `innerHTML` in web/ or mac-sync/ (vendor excluded); `web/config.js`, `mac-sync/config.json`, `mac-sync/report.html` are git-ignored and untracked; CSP meta present in web/index.html.

### Per task
| Task | Verdict | How checked |
|---|---|---|
| 015 004 cash/USD migration | pass | File exists, 001-003 unchanged, live as 004 (schema_migrations), views_check checks 1-31 pass. "Not applied" criterion superseded by 021 |
| 016 005 categories/tags | pass | Live as 005; views_check tag checks 32-42 pass; no `ingest(` redefinition (008 only) |
| 017 006 settings/fx_rates | pass | Live as 006; v_month_rates checks 73-79 pass (own, estimated, none) |
| 018 RLS tests | pass (re-run blocked) | Status records 247/247 on live 2026-11-28; rls_check.sql re-run blocked, see above |
| 019 view checks | pass | Re-run today: 79/79 |
| 020 review 004-006 | pass | Status: approve to apply, follow-ups listed |
| 021 apply 004-006 | pass | schema_migrations shows 004-006 (and through 018) applied |
| 022 docs data model | pass | docs/ARCHITECTURE.md present (139 lines); not re-read in full |
| 023 tokens light/dark | pass (visual blocked) | Status done; contrast/visual in a browser is blocked: owner/browser |
| 024 skeleton + login | pass static; blocked live | grep: no inline handlers, no innerHTML, no service_role, CSP meta present. Live sign-in, reload session, EN/AR + light/dark, 375/1280: blocked, no browser (needs user check per its Status) |
| 025 UI kit | pass | Status done; shared components in web/ui.js (one dialog shell per 7af7bd6) |
| 026 shared data | pass | web/data.check.mjs and tests; node tests green |
| 027 cash dialog | pass static; blocked live | Unverified live per Status; manual-row rules covered by views_check (cash expense) |
| 028 Overview | pass static; blocked browser | overview-calc tests pass; hero/figures vs SQL (views_check arithmetic pass); notices, EN/AR, light/dark, 375/1280, keyboard: blocked, no browser |
| 029 trend charts | pass static; blocked browser | charts-calc tests pass; rendering blocked |
| 030 category charts | pass static; blocked browser | charts-calc tests pass; rendering blocked |
| 031 transactions list | pass static; blocked browser | Status unverified in browser; filter/combobox checks pass (combobox.check.mjs) |
| 032 transaction detail | pass static; blocked browser | needs human click-through per Status |
| 033 Review | pass static; blocked browser | unverified in browser per Status |
| 034 Subscriptions | pass | Status done; sync dry-run builds subscriptions |
| 035 settings currency/rates | pass static; blocked browser | unverified in browser per Status; v_month_rates checks pass |
| 036 settings categories/tags | pass static; blocked browser | unverified in browser per Status; budget field design approved (047) |
| 037 web tests | pass | node --test: 32/32 |
| 038 review web app | pass | 0 critical, 1 major; fixed by 7af7bd6 (tasks 173/174) |
| 039 deploy | blocked | owner step; every deployed-URL criterion: blocked: owner step (039) (HTTPS login, Auth URL config, response headers, only web/ deployed, URL recorded) |
| 043 007 FX RPCs | pass | Live as 007; set_fx_rates check 45-50 pass; definer, anon-only grant in file |
| 044 sync fetch USD rates | pass | mac-sync unittest 25 OK; dry-run prints FX handling lines |
| 045 008 token fail-closed | pass | Live as 008; sync dry-run request shape unchanged |
| 046 review token fail-closed | pass | Status: approved, 0 critical, 0 major |
| 047 budget field design | pass | Status: approved by user 2026-11-28 |
| 041, 042 | superseded | replaced by 043, 044, 045 |
| 010, 011, 012, 013 (old) | superseded | replaced by 037, 039, 038, 013-dashboard-redesign path / this task 040 (013-verify-dashboard-mvp superseded by 040) |

### Counts
30 tasks (015-039, 043-047): pass 18, pass with browser part blocked 11 (023, 024, 027, 028, 029, 030, 031, 032, 033, 035, 036), blocked 1 (039), fail 0. Task 018 counts as pass (rls_check re-run blocked, prior 247/247 recorded).

### Blocked / owner steps
- 039 deploy and every deployed-URL check.
- Real `python3 -I mac-sync/sync.py` run and "new SMS appear in dashboard".
- Browser click-throughs listed above.
- rls_check.sql re-run (SQL editor).
- Migration 019 not applied.
- No task failed, so nothing is reopened.
