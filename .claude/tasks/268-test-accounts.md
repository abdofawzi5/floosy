# 268 — Test: Accounts tab, account edit, account filter, cash account

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 262, 263, 264, 265, 266, 267
- **Can run in parallel with:** none

## Goal
Unit and smoke tests for the new web and MCP code, made-up data only.

## Context (read only these)
- `web/screens/accounts.js` (+ `accounts-calc.js` if any), `web/dialogs/account-edit.js`, `web/screens/transactions.js` (`account` param), `web/dialogs/manual-transaction.js`, `web/tx-row.js`, `web/data.js` `accountName`, `web/dialogs/transaction-detail.js`, `web/screens/settings-tags.js`
- `web/tests/screens-smoke.test.mjs` (mock-db style), `mcp-server/tests/`

## Acceptance criteria
- [ ] `accountName`: label, cash default EN and AR, unknown id.
- [ ] Accounts smoke: rows (incl. Cash with no masked id and a 0-transaction account last), empty and error-with-retry states, EN and AR, row tap to encoded `#transactions?account=…`, pencil opens the edit dialog.
- [ ] Account edit: rename sends `update({ label })`, empty sends `null`; tag toggle on/off sends one insert / one delete with the right ids; error keeps the dialog open with a banner.
- [ ] Transactions `account=`: `eq('account_id', id)`, month rule per design, chip with account name, Back to Accounts, unknown id empty state.
- [ ] Manual dialog: Cash offered once, saves `account_id: 'cash'`; not offered in bank mode.
- [ ] Transaction detail shows "from account" for an account tag; Settings → Tags counts accounts.
- [ ] `node --test web/tests/` and `python3 -I -m unittest discover mcp-server/tests` and `python3 -I -m unittest discover mac-sync/tests` pass; Result gives the pass counts.

## Out of scope
- SQL tests (258/259 own them). Changing production code: a bug goes back to its task.

## Result
Added 20 tests to `web/tests/screens-smoke.test.mjs` (made-up data): accountName (label, blank, cash EN/AR, unknown id); Accounts screen (sort by spend, mask only for BANK:1234, tag chip, Cash dim/last, pencil opens dialog without navigating, cash-only hint, empty, error + Try again, Arabic); account-edit dialog (rename update({label}), empty and default name give null, unchanged writes nothing, one insert / one delete with right ids, failed save keeps dialog open with banner and no onDone/data-changed, 61-char name rejected); transactions account filter (unknown id empty state, Cash chip); manual dialog bank mode has no Cash; tagFromText/tagChip category/account/both EN+AR; transaction detail "From account"; Settings Tags account counts. Existing from executors: accounts-calc, account= filter, Cash offered once. MCP cash pairing already covered by `mcp-server/test_write_tools.py` (add/edit pairing, statement tools refuse cash).
Results: `node --test web/tests/` 274 pass, 0 fail. `mcp-server/tests` 51 pass. `mac-sync/tests` 41 pass. `python3 -I mcp-server/test_write_tools.py` (not in discover path): 12 pass, 1 FAIL `test_no_delete_or_raw_tools`: tool `delete_subscription_link` trips the 'delete' name check. Not accounts-related; test or tool naming needs a decision (production/other task).
