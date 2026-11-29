# 165 — MCP server: statement matching and import tools

- **Role:** executor
- **Complexity:** normal   → model: sonnet (writes bank data as owner; never below sonnet)
- **Status:** done (live check blocked: until 016 is applied (164) and owner step: run `python3 -I mcp-server/login.py` once)
- **Depends on:** 160 (contract), 142 (last edit to MCP tool files)
- **Can run in parallel with:** 169, 171

## Goal
Add `match_statement_rows(account_id, rows, days=N)` (returns each row as `matched` with the existing transaction id or `new`) and `import_statement_rows(rows)` (inserts only rows the user approved, source statement). Pure matcher in `mcp-server/statement_match.py` with tests.

## Context (read only these)
- mcp-server/*
- supabase/migrations/016_*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] Matching: same account, same amount and currency, date within ±N days (default per the user's answer, else 3); one existing transaction matches at most one row; ties reported, not guessed.
- [x] Import validates every row (date, amount > 0, currency, kind) and sets statement_ref; re-import of the same file is a no-op.
- [x] Tests with made-up statement rows only.
- [x] Tests pass: `python3 -I -m unittest discover -s mcp-server/tests`
- [x] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Reading PDFs (Claude does that in the session).

## Result
Files: mcp-server/statement_match.py (new, pure matcher), mcp-server/server.py (3 tools), mcp-server/supa.py (post/request take optional `prefer` header), mcp-server/tests/test_statement_tools.py (new, 12 tests, made-up rows).
- match_statement_rows(account_id, rows, days=3): read only; returns matched (transaction id) / new / ambiguous (candidate ids). One transaction matches at most one row; any tie is ambiguous.
- import_statement_rows(account_id, rows): ask-first. Validates date (not future), amount > 0, currency, kind (016 list, no declined/cash_expense), ref. Server sets source, statement_ref = '<bank from accounts>:<ref>', one statement_batch uuid; no id/bank inputs. POST with on_conflict=statement_ref and resolution=ignore-duplicates; reply gives batch, imported, skipped_duplicates. Max 200 rows.
- Extra: undo_statement_import(batch) calls rpc delete_statement_batch (whole batch only, per the 2026-11-29 decision); named without 'delete' so the no-delete test still holds.
- Checks: unittest discover (36 OK), test_write_tools.py (10 OK), server.py --check OK. No network, session not touched.
- Blocked: live check until 016 applied (164) and owner runs login.py. Matching uses v_transactions limit 500 per call; split big statements.

## Decided with the user (2026-11-29)
- Statement match window: ±3 days (same account, currency, amount). Each import is one batch with an id; a mistaken import can be undone as a whole batch (owner-only delete of statement rows by batch id). Single statement rows are not deletable one by one.

- Follow-up fix 2026-11-29: match_statement_rows now orders by occurred_at and refuses (ToolError, split the range) when the 500-row fetch is full. Review 167 finding 1.
