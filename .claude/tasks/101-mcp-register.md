# 101 — Register the Floosy MCP server for this project

- **Role:** executor
- **Complexity:** simple   → model: haiku (config entry and a few doc lines)
- **Status:** done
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
- Files changed: `.mcp.json` (added `floosy` stdio entry: `python3 -I mcp-server/server.py`; `serena` unchanged), `docs/ARCHITECTURE.md` (new dated Decisions entry: login command `python3 -I mcp-server/login.py`, session in `mcp-server/session.json`, write tools ask before calling, `edit_rule` fails live).
- Checked: `.mcp.json` parses as JSON with both `serena` and `floosy` keys. `rules` has no UPDATE grant in any migration (only insert on priority, pattern, category_id, note in 003), confirming the `edit_rule` note.
- Proposed CLAUDE.md "Commands" lines (not applied, user only): `- MCP server login (one time): \`python3 -I mcp-server/login.py\``; `- MCP server: registered as \`floosy\` in \`.mcp.json\`; session in \`mcp-server/session.json\` (gitignored).`
- Not done: server not started or logged in (no login.py run, no session read). Live `edit_rule` failure left for review 102. Needs a human: run `python3 -I mcp-server/login.py` once and confirm the `floosy` server appears in Claude Code.
