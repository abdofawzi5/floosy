# 099 — MCP server: write tools for categories, rules, tags, rates and manual rows

- **Role:** executor
- **Complexity:** normal   → model: sonnet (writes bank data as the owner through RLS; never below sonnet)
- **Status:** done (live check blocked: owner step)
- **Depends on:** 098, 083 (manual-row contract from migration 011)
- **Can run in parallel with:** 104–108, 150

## Goal
Add named write tools to the MCP server so Claude can edit data in a session, always as the owner through RLS.

## Context (read only these)
- mcp-server/server.py, mcp-server/supa.py
- supabase/migrations/003_owner_rls.sql, 004_cash_usd.sql (grants), 005 (rules, tags, transaction_tags), 006 (fx_rates), 011 (from 083: manual rows)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] Tools: `set_merchant_category(merchant_id, category_id)`, `add_rule(pattern, category_id, priority)`, `edit_rule(id, …)`, `add_manual_transaction(...)` and `edit_manual_transaction(id, ...)` (exactly the columns migration 011 grants), `tag_transaction(transaction_id, tag_id)`, `untag_transaction(...)`, `set_rate(month, egp_per_usd)` (source `manual`).
- [x] Each tool validates inputs like 098 and returns the changed row(s) so Claude can show what happened.
- [x] No delete tool except `untag_transaction` and editing a rule; no tool writes `source`, `id`, or SMS-only columns.
- [x] Tool descriptions say "ask the user before calling" for every write tool.
- [x] A DB rejection (RLS, constraint) comes back as `isError: true` with Supabase's message.
- [x] Tests pass: `python3 -I -m py_compile mcp-server/server.py`
- [x] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Feature tools (142), statement import (165).
- Any migration.

## Result
- Files: `mcp-server/server.py` (8 write tools, validators, `_obj` takes `required`), new `mcp-server/test_write_tools.py` (10 stub tests, made-up data, no network).
- Manual rows: `source='manual'` forced, rate given means `fx_source='manual'`; edit filters `source=eq.manual`; no id/source/bank sent. Empty PATCH/DELETE result is an error. DB errors pass through as `isError`.
- Checked: `python3 -I -m py_compile mcp-server/server.py`, `python3 -I mcp-server/test_write_tools.py` (OK), `server.py --check`.
- FINDING: no migration grants UPDATE on `rules` (003 grants insert only), so `edit_rule` will come back as a DB rejection until a migration adds `grant update (...) on rules` plus an update policy. Out of scope here (no migrations).
- Skipped: set_rate uses PATCH then POST (no upsert); cannot clear fx_rate or note via edit.
- blocked: live end-to-end check, owner step: run `python3 -I mcp-server/login.py` once.

- Follow-up (review 102): added supabase/migrations/019_rules_update.sql (UPDATE grant + owner_update policy; not applied, owner step); edit_rule tests now cover success + DB rejection; merchant_id uses _str (max 120, commas allowed); stdin errors=replace; supa.py refuses redirects; ARCHITECTURE updated. All three checks pass.

- 019 live test: RLS_CHECK REPORT: 20 of 20 PASS, 0 FAIL (supabase/tests/live/019_check.sql, rolled back)
