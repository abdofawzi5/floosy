# 194 — MCP tools: list, set and delete subscription links

- **Role:** executor
- **Complexity:** normal   → model: sonnet (feature in one module)
- **Status:** done
- **Depends on:** 191 (schema written)
- **Can run in parallel with:** 192, 193

## Goal
Add floosy MCP tools so Claude can read Apple-billed charges and write link rows as the signed-in owner (RLS applies): `list_subscription_links`, `set_subscription_link` (upsert on merchant_id+currency+amount), `delete_subscription_link`. Write tools are described as "ask the user before calling".

## Context (read only these)
- mcp-server/server.py (existing write tools, e.g. manual transactions), mcp-server/supa.py, mcp-server/tests/test_write_tools style, migration 021
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Three tools added following existing tool style; inputs validated (same limits as 021 checks) before any request.
- [ ] No service-role key, no sync token; uses the owner session only.
- [ ] Unit tests in `mcp-server/tests/` with made-up rows and a stubbed client.
- [ ] Tests pass: `python3 -I -m unittest discover mcp-server/tests`
- [ ] docs/ARCHITECTURE.md MCP tools row updated.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Matching real data (196), web UI.

## Result
- Changed: `mcp-server/server.py` (3 tools + validators mirroring 021 checks), new `mcp-server/tests/test_subscription_links.py` (8 tests), ARCHITECTURE.md MCP row.
- `set_subscription_link`: id given = patch by id; else lookup (merchant_id, currency, amount) then patch or post (PostgREST on_conflict cannot target the partial unique index); no merchant_id = insert. Null clears optional fields.
- Checked: `python3 -I -m unittest discover mcp-server/tests` 50 OK. Not run live (021 not applied).
- Not done: tool to read Apple-billed charges from `subscriptions` (task lists only the three link tools).
