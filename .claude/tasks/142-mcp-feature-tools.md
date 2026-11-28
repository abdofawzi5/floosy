# 142 — MCP server: tools for flags, worth-it, letters and range tags

- **Role:** executor
- **Complexity:** normal   → model: sonnet (owner writes through RLS; never below sonnet)
- **Status:** todo
- **Depends on:** 099, 103 (server verified), 119 (013–015 live), 108 (012 live)
- **Can run in parallel with:** 126–141 (different files)

## Goal
Add MCP tools: `get_flags`, `set_flag(key, on)`, `set_worth_it(transaction_id, value)`, `letter_inputs(month)` (month and previous month totals by category, biggest changes, regret totals if any — numbers only, no SMS text), `store_letter(month, lang, body)`, `add_tag_range/edit_tag_range/delete_tag_range`.

## Context (read only these)
- mcp-server/server.py
- supabase/migrations/012–015
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Inputs validated as in 098; flag keys checked against the same 11 keys; letter body plain text ≤ 4000 chars.
- [ ] Write tools say "ask the user before calling".
- [ ] Tests added in mcp-server/tests for the new tools (fake server).
- [ ] Tests pass: `python3 -I -m unittest discover -s mcp-server/tests`
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
