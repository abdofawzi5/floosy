# 100 — MCP server: unit tests with a fake Supabase

- **Role:** tester
- **Complexity:** normal   → model: sonnet (tests for auth and token handling: never below sonnet)
- **Status:** todo
- **Depends on:** 099
- **Can run in parallel with:** 104–108, 150

## Goal
Write and run `mcp-server/tests/` (unittest, stdlib) against a local fake HTTP server, made-up data only.

## Context (read only these)
- mcp-server/*.py
- mac-sync/tests/test_fx.py (style)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Protocol: initialize → tools/list → tools/call round trip over pipes; unknown method → -32601; bad arguments → `isError`.
- [ ] Auth: expired access token triggers one refresh; the rotated refresh token is saved; session file mode is 600; a second 401 after refresh surfaces an error (no loop).
- [ ] No token appears in stdout/stderr output of any test run.
- [ ] Filter safety: a search text containing `,()*` cannot change the PostgREST filter.
- [ ] Redaction self-check for `example_sms` passes.
- [ ] Tests pass: `python3 -I -m unittest discover -s mcp-server/tests`
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Live Supabase calls.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
