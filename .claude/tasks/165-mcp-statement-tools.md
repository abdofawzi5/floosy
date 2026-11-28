# 165 — MCP server: statement matching and import tools

- **Role:** executor
- **Complexity:** normal   → model: sonnet (writes bank data as owner; never below sonnet)
- **Status:** todo
- **Depends on:** 160 (contract), 142 (last edit to MCP tool files)
- **Can run in parallel with:** 169, 171

## Goal
Add `match_statement_rows(account_id, rows, days=N)` (returns each row as `matched` with the existing transaction id or `new`) and `import_statement_rows(rows)` (inserts only rows the user approved, source statement). Pure matcher in `mcp-server/statement_match.py` with tests.

## Context (read only these)
- mcp-server/*
- supabase/migrations/016_*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Matching: same account, same amount and currency, date within ±N days (default per the user's answer, else 3); one existing transaction matches at most one row; ties reported, not guessed.
- [ ] Import validates every row (date, amount > 0, currency, kind) and sets statement_ref; re-import of the same file is a no-op.
- [ ] Tests with made-up statement rows only.
- [ ] Tests pass: `python3 -I -m unittest discover -s mcp-server/tests`
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Reading PDFs (Claude does that in the session).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- Statement match window: ±3 days (same account, currency, amount). Each import is one batch with an id; a mistaken import can be undone as a whole batch (owner-only delete of statement rows by batch id). Single statement rows are not deletable one by one.
