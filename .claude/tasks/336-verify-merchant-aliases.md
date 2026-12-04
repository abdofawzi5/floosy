# 336 — Verify: a merge stays permanent across syncs

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (security-sensitive: never below sonnet)
- **Status:** done (next real sync pending owner)
- **Depends on:** 333, 334, 335
- **Can run in parallel with:** none
- **Files:** read-only (task files' Status/Result and one WORKLOG entry only).

## Goal
Pass/fail every acceptance criterion of 329, 330, 331, 333, 334 and 335 against the repo and the live DB.

## Acceptance criteria
- [ ] Each criterion of 329–335 checked and marked pass/fail with evidence (counts, command output; no real names or amounts).
- [ ] Live: `select count(*) from merchant_aliases where id = merchant_id` = 0; no alias whose `merchant_id` has no merchants row; no merchants row whose id is also an alias id.
- [ ] Live: as anon (publishable key), `merchant_aliases` is not readable (REST returns an error or empty).
- [ ] Tests pass: `node --test web/tests/`, `python3 -I -m unittest discover mcp-server/tests`, `python3 -I -m unittest discover mac-sync/tests`.
- [ ] On pass: main session commits and pushes to `main`.

## Out of scope
- Fixing anything (send failures back to the owning task).

## Result
Verdict (2026-12-04): NOT PASS yet. Repo evidence good; live-DB evidence missing because the verifier had no Supabase MCP tool (ToolSearch not available).
- Pass (repo): 329 (only new file under supabase/migrations; table, check, RLS, revokes, merge and ingest grants, NOT APPLIED header present), 330 (check_embed IDENTICAL; README line present; mcp 58 OK, mac-sync OK), 331 (single read-only select, header present, no write keywords), 334 (no `limit` in merchant-merge.js; node tests 407 pass 0 fail), 333 ARCHITECTURE 031 entry + Security line present.
- Pass (live): anon REST on merchant_aliases returns 401 / 42501 permission denied.
- 333: owner OK, pre/post check 54/0 recorded by main session (not re-run); advisor note recorded; missing header comment in apply_migration text is cosmetic (comments only, functional bodies same), accepted; next real sync = pending owner.
- Not verified: live alias invariants (id=merchant_id, dangling merchant_id, alias id also a merchants row), 335 criteria (Result empty, owner merges and post-sync state unproven), advisor re-check.
- Next: rerun the three live selects and 335 checks with Supabase MCP, fill 335 Result, then re-verify.
- Main session follow-up (2026-12-04, Supabase MCP): live alias invariants all 0 (self, dangling, alias id also a merchant); 335 live checks pass (see 335 Result); advisor checked after apply (333). Verdict: PASS, except the after-next-sync recheck (pending owner).
