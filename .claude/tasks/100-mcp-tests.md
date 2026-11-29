# 100 — MCP server: unit tests with a fake Supabase

- **Role:** tester
- **Complexity:** normal   → model: sonnet (tests for auth and token handling: never below sonnet)
- **Status:** done (live parts blocked: owner step: run `python3 -I mcp-server/login.py` once)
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
- Added `mcp-server/tests/test_server.py` (13 tests, stdlib, stubs, made-up data, temp session dir; real session.json untouched). Covers: initialize/tools/list/tools/call over pipes, -32601, -32700, -32602, bad args and unknown tool isError; auth (one refresh on expiry, rotated refresh token saved, mode 600, second 401 no loop, no token in output, no session -> login hint); filter safety for search text; redaction self-check + review_inbox; edit_rule permission-denied error path; set_rate PATCH then POST (and skips POST if PATCH hit).
- Existing `mcp-server/test_write_tools.py` (10 tests) still passes.
- Run: `python3 -I -m unittest discover -s mcp-server/tests` -> 13 OK.
- NEEDS MIGRATION: `rules` has INSERT grant only (003), so `edit_rule` fails live; add a migration granting UPDATE on rules (+ RLS update policy).
- blocked: owner step: run `python3 -I mcp-server/login.py` once, then live smoke tests of the write tools.
