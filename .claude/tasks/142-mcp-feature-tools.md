# 142 — MCP server: tools for flags, worth-it, letters and range tags

- **Role:** executor
- **Complexity:** normal   → model: sonnet (owner writes through RLS; never below sonnet)
- **Status:** done (live check blocked: owner step: run `python3 -I mcp-server/login.py` once)
- **Depends on:** 099, 103 (server verified), 119 (013–015 live), 108 (012 live)
- **Can run in parallel with:** 126–141 (different files)

## Goal
Add MCP tools: `get_flags`, `set_flag(key, on)`, `set_worth_it(transaction_id, value)`, `letter_inputs(month)` (month and previous month totals by category, biggest changes, regret totals if any — numbers only, no SMS text), `store_letter(month, lang, body)`, `add_tag_range/edit_tag_range/delete_tag_range`.

## Context (read only these)
- mcp-server/server.py
- supabase/migrations/012–015
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] Inputs validated as in 098; flag keys checked against the same 11 keys; letter body plain text ≤ 4000 chars.
- [x] Write tools say "ask the user before calling".
- [x] Tests added in mcp-server/tests for the new tools (fake server).
- [x] Tests pass: `python3 -I -m unittest discover -s mcp-server/tests`
- [x] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web.

## Result
Added 8 tools to mcp-server/server.py: get_flags, set_flag (merges into settings.features, 11 keys), set_worth_it (true/false/null), letter_inputs (numbers only), store_letter (update body, else insert; en/ar, <=4000 plain chars), add/edit/delete_tag_range (uuid id, since<=until). Writes say "ask the user before calling". Tests: mcp-server/tests/test_feature_tools.py (stubbed, 8 tests); mcp-server/test_write_tools.py no-delete test now allows delete_tag_range. Checked: unittest discover 23 OK, test_write_tools 10 OK, server.py --check OK. Not done: live check against Supabase (blocked: owner step: run login.py once).
