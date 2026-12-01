# 233 — Verify: subscription logos after the fallback

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** todo
- **Depends on:** 231, 232, and one sync run by the owner
- **Can run in parallel with:** any web task

## Goal
Check 231's acceptance criteria and that the earlier misses now have logos.

## Context (read only these)
- `.claude/tasks/231-sync-logo-fallback.md`, `.claude/tasks/232-logo-retry-reset.md`

## Acceptance criteria
- [ ] Every criterion in 231 is checked against the diff, and its tests pass: `python3 -I -m unittest discover mac-sync/tests` and `python3 -I mac-sync/test_logos.py`
- [ ] Read-only count via `execute_sql`: of `subscription_links` with an `app_domain`, how many now have `logo_data`. Record the counts only (before is about 11 with a domain, 3 of them missing a logo). Any link with a domain that still has no logo is listed by id only, with the likely reason.
- [ ] Pass/fail recorded in 231 and 233 Result. One WORKLOG entry.

## Out of scope
- Fixing anything. A failure goes back to 231.

## Result
