# 102 — Security review: MCP server auth and tools

- **Role:** reviewer
- **Complexity:** complex   → model: opus (auth, secrets, data writes: opus)
- **Status:** todo
- **Depends on:** 100, 101
- **Can run in parallel with:** 104–108, 150 (read-only)

## Goal
Review `mcp-server/` for security and correctness. Read-only; findings to the task Result.

## Context (read only these)
- mcp-server/**
- .gitignore
- .mcp.json
- docs/ARCHITECTURE.md Security section
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked and reported: no service-role key anywhere; sync token not read or used; session file perms and atomic write; refresh rotation cannot lose the session; tokens never logged; HTTPS only.
- [ ] Checked: every tool validates input; no PostgREST filter injection; no raw SQL; write tools match migration 011 grants; redaction of `example_sms` is adequate.
- [ ] Checked: stdout carries JSON-RPC only; a malformed line does not crash the server.
- [ ] Findings graded critical / major / minor; any critical goes back to an executor (097–099 owner).
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
