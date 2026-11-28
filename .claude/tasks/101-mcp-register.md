# 101 — Register the Floosy MCP server for this project

- **Role:** executor
- **Complexity:** simple   → model: haiku (config entry and a few doc lines)
- **Status:** todo
- **Depends on:** 100
- **Can run in parallel with:** 104–108, 150

## Goal
Add the Floosy server to `.mcp.json` so Claude Code in this project can use it, and document how to log in.

## Context (read only these)
- .mcp.json
- .gitignore
- docs/ARCHITECTURE.md (Commands-like notes go here, not CLAUDE.md)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `.mcp.json` gets a `floosy` stdio entry: `python3` with args `-I mcp-server/server.py`; serena entry unchanged.
- [ ] docs/ARCHITECTURE.md gets the one-time login command `python3 -I mcp-server/login.py` and where the session lives.
- [ ] Result proposes the CLAUDE.md "Commands" lines; CLAUDE.md is changed only by the user (or with the user's explicit go-ahead).
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- CLAUDE.md edits without user go-ahead.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
