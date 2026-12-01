# 186 — MCP: statement matching sees hidden SMS rows

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 180 (020 live)
- **Can run in parallel with:** 181 (different files)

## Goal
Review 179, minor finding 1: `match_statement_rows` in `mcp-server/server.py` reads `v_transactions`, which leaves out hidden SMS rows (020). A hidden charge then looks "new" when its statement is imported, and `import_statement_rows` adds it back to the totals. Make statement matching compare against the `transactions` table so hidden rows still count as existing.

## Context (read only these)
- mcp-server/server.py (`match_statement_rows`, and any other duplicate check in the statement import path)
- mcp-server/tests/test_statement_tools.py
- Graphify first: `graphify query "<question>"` before grepping or reading source.

## Acceptance criteria
- [ ] `match_statement_rows` reads `transactions` (same select, filters and 500-row guard). Every other statement-import duplicate check that reads `v_transactions` is switched the same way; list/search tools keep `v_transactions`.
- [ ] A test proves the matcher queries `transactions`, not `v_transactions` (made-up data only).
- [ ] `python3 -I -m unittest discover mcp-server/tests` passes.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Result
- Files changed: `mcp-server/server.py` (`match_statement_rows` now reads `transactions`; same select, filters and 500-row guard), `mcp-server/tests/test_statement_tools.py` (extra assert in `test_tool_filters_by_account` that the matcher queries `transactions`).
- Other duplicate checks: none. `import_statement_rows` dedupes via `on_conflict=statement_ref` on `transactions`. List/search tools (`list_transactions`, `search_transactions`) keep `v_transactions`.
- Check: `python3 -I -m unittest discover mcp-server/tests` → Ran 42 tests, OK.
- Graph: `graphify update .` run after the edit.
