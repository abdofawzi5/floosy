# 013 — Verify dashboard MVP

- **Role:** verifier
- **Complexity:** normal   → model: sonnet
- **Status:** superseded by 040 (2026-11-28; planned against the old design 004, re-planned against the approved 013/014 design)
- **Depends on:** 012 (approved)
- **Can run in parallel with:** none

## Goal
Pass/fail every acceptance criterion of tasks 001–011 on the deployed URL and the live DB, plus the Mac sync regression.

## Acceptance criteria
- [ ] Each criterion of 001–011 marked pass/fail in Result with how it was checked.
- [ ] `supabase/tests/rls_check.sql` runs clean; `node --test web/tests/` passes.
- [ ] Logged out on the production URL: a direct `curl` to `/rest/v1/transactions` with only the publishable key returns `[]` or 401/permission denied.
- [ ] User runs `python3 -I mac-sync/sync.py`; it completes, new SMS appear in the dashboard.
- [ ] Any fail → task reopened with the failing criterion; escalation rule from CLAUDE.md applied on second failure.

## Out of scope
- Fixing anything.

## Result
<!-- Filled by the agent when done. -->
