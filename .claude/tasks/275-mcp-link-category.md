# 275 — MCP: link category_id, and set/clear a transaction's subscription

- **Role:** executor
- **Complexity:** normal   → model: sonnet (write tools; the DB enforces the hand-edit guard)
- **Status:** done
- **Depends on:** 272 (column names, trigger behaviour); D4 decided: yes; D11 answered
- **Can run in parallel with:** 273, 274, 276, 277, 284, 285
- **Files:** `mcp-server/server.py` only

## Goal
Claude can set a subscription's category and can fix which subscription a transaction belongs to, but never over the owner's hand edit.

## Context (read only these)
- `mcp-server/server.py`: `LINK_FIELDS`, `_link_fields`, `set_subscription_link` (~L492-545); an existing transaction write tool that patches one row by id (find it with graphify, e.g. the one using `category_override` ~L229); `TOOLS` entries for the link tools (~L636-650); `ASK`
- `supabase/migrations/028_subscription_link_tx.sql` (sources, the refusal message)

## Acceptance criteria
- [ ] `set_subscription_link`:
  - `category_id` is in `LINK_FIELDS`; it accepts a non-empty string or null, and anything else is rejected before any request;
  - the schema and description say a linked transaction counts under this category in all spending.
- [ ] New tool `set_transaction_subscription(transaction_id, link_id | null)`. It patches only `subscription_link_id` and `subscription_link_source: 'claude'`. The description says it refuses rows the owner set by hand, and that null means "not a subscription". Input is validated before any request. The DB refusal is returned as a clear tool error, not a crash. Ends with `ASK`, like the other write tools.
- [ ] No tool can write `manual` or `auto`. Resetting to automatic is the owner's choice in the web (D11).
- [ ] The transaction read tool, or `list_transactions` if it selects named columns, returns `subscription_link_id` and `subscription_link_source`.
- [ ] Existing tests pass: `python3 -I -m unittest discover mcp-server/tests`.

## Out of scope
- New tests (278). Auth, login or other tools.

## Result
Changed `mcp-server/server.py` only.
- `category_id` added to `LINK_FIELDS`/`_link_fields` (SLUG string or null; other types rejected before any request); schema + description say a linked transaction counts under it in all spending.
- New `set_transaction_subscription(transaction_id, link_id|null)`: `link_id` key required, int 1..2^53 or null; patches only `subscription_link_id` and `subscription_link_source: 'claude'` (always sent). DB refusal ("...by hand...") becomes a clear ToolError. Ends with ASK. No tool writes manual/auto.
- Open item closed (follow-up): `TX_COLS` now lists `subscription_link_id` and `subscription_link_source` (migration 030 is live). Nothing else changed.
- Checks: `python3 -I -m unittest discover mcp-server/tests` OK (51 at first; 58 on the follow-up run). Stubbed-supa manual run: payload, null, missing/bad link_id, refusal message, category_id 5 rejected / null cleared.
- Pre-existing, not mine: `mcp-server/test_write_tools.py::test_no_delete_or_raw_tools` fails (stale, flags `delete_subscription_link`); fails identically without my change.

