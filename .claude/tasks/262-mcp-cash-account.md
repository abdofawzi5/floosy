# 262 — MCP server: cash account rules

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 260 (contract of 026 settled). Commit only after 261 is applied.
- **Can run in parallel with:** 257, 261, 263, 264, 266

## Goal
Make `mcp-server/server.py` match migration 026: `cash` is a real account that only `cash_expense` rows use. No new account-tag tools (YAGNI: tag reads already include inherited account tags through `v_transactions`; the owner tags accounts in the web).

## Context (read only these)
- `mcp-server/server.py`: `_manual_fields` (~line 215-240), `add_manual_transaction` (~line 243), `edit_manual_transaction`, `match_statement_rows` / `import_statement_rows` (~lines 420-455), the tool descriptions (~lines 546-615)
- `mcp-server/tests/` (existing style), `mcp-server/test_write_tools.py`

## Acceptance criteria
- [ ] `add_manual_transaction`: `cash_expense` accepts no `account_id` or `account_id='cash'`; any other kind needs an account that is not `cash`. Clear `ToolError` messages.
- [ ] `edit_manual_transaction` follows the same pairing when `kind` or `account_id` is sent.
- [ ] `match_statement_rows` and `import_statement_rows` refuse `account_id='cash'` with a `ToolError` before any network call.
- [ ] Descriptions updated: `account_id` "Account id; `cash` (or omit) for cash_expense"; `list_accounts` "List accounts: bank cards/accounts and Cash".
- [ ] Unit tests (made-up data) cover each rule above. `python3 -I -m unittest discover mcp-server/tests` passes (and the existing mac-sync suite still passes).

## Out of scope
- Account-tag tools. Any SQL. `login.py`, `supa.py`.

## Result
- `mcp-server/server.py`: new `_pair_cash` used by add and edit (cash_expense -> account_id 'cash', omitted = cash; other kind needs non-cash account; edit with account_id 'cash' alone is refused); `match_statement_rows`/`import_statement_rows` refuse 'cash' before network; descriptions updated.
- `mcp-server/test_write_tools.py`: 3 new tests (add pairing, edit pairing, statement refusal).
- Checked: `unittest discover mcp-server/tests` 51 OK; mac-sync suite OK. `test_write_tools.py` has 1 PRE-EXISTING failure (`test_no_delete_or_raw_tools` flags `delete_subscription_link`), not from this task; its file is not in the discover path.
