# 040 — Verify the dashboard build

- **Role:** verifier
- **Complexity:** normal   → model: sonnet
- **Status:** todo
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
<!-- Filled by the agent when done. -->
