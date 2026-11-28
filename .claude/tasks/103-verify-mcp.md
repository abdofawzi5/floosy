# 103 — Verify: MCP server works live as the owner

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** todo
- **Depends on:** 102 (no open critical findings); the user has run `python3 -I mcp-server/login.py` once
- **Can run in parallel with:** 104–113

## Goal
Check 097–101 acceptance criteria, then a live smoke test: in a Claude session the `floosy` tools are listed and `month_totals` and `review_inbox` return data.

## Context (read only these)
- .claude/tasks/097..102
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion of 097–101 marked pass/fail with evidence.
- [ ] Live: tools listed; one read tool answers; a non-owner session (if available) returns nothing.
- [ ] `git status` shows no session/config file staged.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing anything.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- MCP login uses the emailed 6-digit code. The owner adds {{ .Token }} to the Supabase magic-link email template (one manual dashboard step; 103 lists it). No pasting refresh tokens from the browser.
