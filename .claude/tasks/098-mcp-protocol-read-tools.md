# 098 — MCP server: stdio JSON-RPC core and read tools

- **Role:** executor
- **Complexity:** normal   → model: sonnet (one module, protocol plumbing; auth already done in 097)
- **Status:** done
- **Depends on:** 097
- **Can run in parallel with:** 104–108, 150 (different files)

## Goal
Add `mcp-server/server.py`: a stdio MCP server (JSON-RPC 2.0, newline-delimited) with `initialize`, `tools/list`, `tools/call`, and named read tools. No raw SQL tool.

## Context (read only these)
- mcp-server/supa.py (097)
- supabase/migrations/001_schema.sql ~L174 (v_review), 005 (v_transactions), 006 (v_month_rates), 011 file from 083 (current v_review)
- MCP spec: initialize handshake, tools/list inputSchema, tools/call result `content` with `type: text`, `isError`
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Protocol: answers `initialize` (protocolVersion echo or the latest it supports, `capabilities.tools`), `notifications/initialized` (no reply), `tools/list`, `tools/call`, `ping`; unknown method → JSON-RPC error -32601. Only JSON goes to stdout; logs go to stderr.
- [ ] Read tools, each with a JSON Schema and one-line description: `list_transactions` (month, account, category, kind, limit ≤ 500), `search_transactions` (text in merchant/description, date range), `month_totals` (v_monthly_totals + v_monthly_summary for one month or a range), `review_inbox` (v_review), `list_categories`, `list_tags`, `list_rules`, `list_accounts`, `list_rates` (v_month_rates).
- [ ] `review_inbox` returns `example_sms` redacted: every digit run of 3+ digits masked as `#`, card/account fragments removed; the redaction function is pure and has a self-check.
- [ ] Every argument is validated (type, enum, length, date format) before it reaches PostgREST; values go in as query params with PostgREST operators built by the server, never by string-joining user text into filter syntax (`,` `(` `)` escaped or rejected).
- [ ] A tool error returns `isError: true` with a short message; the server never crashes on bad input.
- [ ] Runs as `python3 -I mcp-server/server.py`.
- [ ] Tests pass: `python3 -I -m py_compile mcp-server/server.py`
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Write tools (099).
- Feature-specific tools (142, 165).

## Result
- Added `mcp-server/server.py` (stdio JSON-RPC: initialize, notifications, ping, tools/list, tools/call; -32601 for unknown; logs to stderr). 9 read tools, no SQL tool. Args validated (type, enum, length, date/month format, unknown keys rejected); search text containing `, ( ) * % " \` is rejected, never escaped; values go in as query params. `review_inbox` redacts `example_sms` via pure `redact_sms` (self-check: `python3 -I mcp-server/server.py --check`).
- Checked: `py_compile`, `--check`, faked `supa.request` run of handshake, bad inputs, search/month params, stdio ping + parse error. Not checked against a live Supabase (no session); column list in `TX_COLS` and the 011 v_review follow migrations 001-006 (011 file absent).
