# 270 — Verify: Accounts feature

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (includes checking the security criteria of 258/259/261)
- **Status:** partial (code PASS; live/browser/rls_check/views_check checks pending owner)
- **Depends on:** 269 (no open critical/major findings)
- **Can run in parallel with:** none

## Goal
PASS/FAIL every acceptance criterion of 257-268 with file:line evidence.

## Context (read only these)
- `.claude/tasks/257`–`268` task files and the files each one names

## Acceptance criteria
- [ ] Each criterion of 257-268 marked PASS or FAIL with evidence.
- [ ] `node --test web/tests/`, `python3 -I -m unittest discover mac-sync/tests`, `python3 -I -m unittest discover mcp-server/tests` pass.
- [ ] Owner live checks listed in Result: open Accounts in EN and AR; Cash row present with the old cash expenses counted; rename an account and reset it; tag an account and see the tag on an old and a newly synced transaction; tap through to Transactions; add a cash expense (web and, if set up, the iPhone Shortcut) and see it on Cash.
- [ ] Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing anything; failures go back to their task.

## Result
Verifier, 2026-12-01. Tests re-run by me: `node --test web/tests/` 275 pass/0 fail; `python3 -I -m unittest discover mac-sync/tests` 51 OK; `python3 -I -m unittest discover mcp-server/tests` 51 OK. `python3 -I mcp-server/test_write_tools.py`: 12 pass, 1 fail `test_no_delete_or_raw_tools` (`delete_subscription_link`, pre-existing in HEAD, out of scope).

Per task:
- 257 design: PASS. `docs/design/accounts/` has DESIGN.md (121 lines), prototype.html/.css/.js; owner approved 2026-12-01.
- 258 cash migration: PASS. `026_cash_account.sql` + `026_check.sql`; live 26/27 assertions pass (task 261); review 260 no blockers.
- 259 account tags migration: PASS. `027_account_tags.sql` + `027_check.sql`; live 42 assertions pass (261); security criteria (grants, 4 is_owner() policies, security_invoker view) confirmed by review 260 and live check.
- 260 review: PASS (0 critical/major).
- 261 apply: PARTIAL. 026/027 applied and live checks pass. PENDING OWNER (not failed): rls_check.sql and views_check.sql not run (too large, no psql); advisor WARN `auth_allow_anonymous_sign_ins` on account_tags/accounts to accept.
- 262 MCP cash: PASS. server.py `_pair_cash` (lines 242-252) used by add/edit (261, 271); statement tools refuse 'cash' (438, 454); 51 mcp tests OK incl. 3 new.
- 263 web cash: PASS. accountName in data.js, dialog sends 'cash', tx-row unused option removed after review; tests pass.
- 264 account edit dialog: PASS. web/dialogs/account-edit.js; review MAJOR (partial-save retry) fixed with a test (269).
- 265 accounts screen: PASS (code/tests). app.js:25-33 tab + route, aria-label on pencil (accounts.js:42). Browser/360px/RTL visual: PENDING OWNER.
- 266 account filter: PASS (code/tests). Browser view pending.
- 267 tag source labels: PASS on code, but task file still says Status todo with empty Result (executor never closed it). Evidence: ui.js:172-181 tagFromText/tagChip fromAccount; transaction-detail.js:65-75 reads account_tags by account_id with fallback, :124 labels; settings-tags.js:146-155 adds "N accounts" EN/AR; tests in 268. Needs the executor to set Status/Result.
- 268 tests: PASS (20 tests; counts above).
- 269 review: PASS; major + 2 minors fixed.

Owner live checks remaining:
1. Run supabase/tests/rls_check.sql and views_check.sql in the Supabase SQL editor; paste REPORT lines in task 261. Accept the two advisor WARNs.
2. Open Accounts in EN and AR (360px, ~600px, desktop, RTL): tab bar usable, rows readable.
3. Cash row present, old cash expenses counted.
4. Rename an account, then reset it (empty name).
5. Tag an account: tag shows on an old and a newly synced transaction ("From account X"); Settings > Tags shows "N accounts".
6. Tap a row through to Transactions (account chip, Back to Accounts, Cash filter).
7. Add a cash expense (web, and the iPhone Shortcut if set up); it appears on Cash.
Also: decide on delete_subscription_link vs test_no_delete_or_raw_tools.

Verdict: code and automated criteria PASS; overall PARTIAL until the owner checks above are done.
