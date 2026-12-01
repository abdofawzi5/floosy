# 269 — Review: Accounts web + MCP diff

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 268
- **Can run in parallel with:** none

## Goal
Read-only review of the changes from 262-268.

## Context (read only these)
- `git diff` of `web/` and `mcp-server/` since 261
- `docs/design/accounts/DESIGN.md`, `CLAUDE.md` → Code rules, the `code-quality` skill

## Acceptance criteria
- [ ] "One component per UI element": no forked chip, dialog, row, toggle or picker; new abilities are options on the shared component; one `accountName`, no screen-local account labels.
- [ ] No code path still treats "account_id null" as cash (grep `'cash'` and `account_id` in `web/` and `mcp-server/`).
- [ ] Hash params go through `.eq()`, never string-built; names rendered via text/bdi; EN/AR strings paired; aria-labels and 44px targets; no real data in tests.
- [ ] Findings rated critical / major / minor and routed to their task (262-267).
- [ ] Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done. -->

Review 2026-12-01 (reviewer). No critical. node --test web/tests: 274 pass. mcp tests: 1 fail (test_no_delete_or_raw_tools, delete_subscription_link) is pre-existing at HEAD, not from this diff.
- MAJOR web/dialogs/account-edit.js:39-46 (task 264): partial save leaves stale `account.label`/`start`. Retry re-inserts already-added tags, PK (account_id, tag_id) rejects it, so Save fails forever until the dialog is closed; screen behind shows old data. Fix: after each successful write update `start`/label baseline, and on any failure after a success call dataChanged(). 
- MINOR web/tx-row.js:36 + web/screens/transactions.js:126, web/dialogs/subscription-charges.js:44,50 (task 263): `accounts` option unused; remove it and both accMap-for-txRow uses (transactions.js still needs accMap for chip, line 187).
- MINOR web/dialogs/manual-transaction.js:134 (task 263): `row.account_id ?? (bank ? null : 'cash')` still maps null to cash. Drop the fallback once 026 backfill is confirmed.
- transactions.js: 7 hunks, coherent, no duplicates or markers, node --check ok. acct filter via .eq, capped 200.
- One-component rule ok: one accountName, tagChip/chipOf/listRow reused. Security ok: bdi/textContent, encodeURIComponent, no secrets, made-up test data.

### Review fixes (executor)
- account-edit: baseline (label + start tags) moves forward after each successful write; dataChanged() once if any write succeeded before a failure; test added (retry sends only the delete).
- tx-row: unused `accounts` option removed, with callers (transactions, subscription-charges; its load()/accMap too).
- manual-transaction: dropped null-means-cash fallback (migration 026 live, DB guard fills cash).
- node --test web/tests/: 275 pass, 0 fail.
