# 195 — Test: subscription link tools and live 021 behaviour

- **Role:** tester
- **Complexity:** normal   → model: sonnet (unit/integration tests)
- **Status:** done
- **Depends on:** 193, 194
- **Can run in parallel with:** none

## Goal
Extend and run tests for the 194 tools; one live round-trip with a made-up link row (created and deleted) through the MCP tools.

## Context (read only these)
- mcp-server/tests/, .claude/tasks/194-*.md, .claude/tasks/193-*.md

## Acceptance criteria
- [x] Edge cases covered: bad domain, too-long name, duplicate key upsert, unknown merchant, delete of missing id.
- [x] Live round-trip done with a made-up name and removed afterwards (shown in Result).
- [x] Tests pass: `python3 -I -m unittest discover mcp-server/tests`
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Production code changes (report bugs).

## Result
- Changed: added `test_unknown_merchant_error_surfaces` to `mcp-server/tests/test_subscription_links.py` (9 tests there). Existing tests already cover bad domain, too-long name (81 chars), upsert-updates-match, delete of missing id.
- `python3 -I -m unittest discover mcp-server/tests`: 51 tests OK.
- Live round-trip (owner session.json worked, made-up ZZTEST rows only, via server.call_tool): set (no merchant) -> id 1 inserted; list shows it; set by id patched plan/cycle; set with merchant_id 'zz-nope' -> isError, 409 FK violation `subscription_links_merchant_id_fkey` (no row created); delete id 1 -> ok; delete id 1 again -> isError "not found, or not allowed to change"; final list `[]` (table clean, 0 rows).
- Not covered live: the lookup-then-patch upsert path with a real merchant_id (needs a real merchant row; unit-tested with stub only). No bugs found.
