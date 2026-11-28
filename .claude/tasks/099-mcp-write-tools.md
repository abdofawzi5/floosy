# 099 — MCP server: write tools for categories, rules, tags, rates and manual rows

- **Role:** executor
- **Complexity:** normal   → model: sonnet (writes bank data as the owner through RLS; never below sonnet)
- **Status:** todo
- **Depends on:** 098, 083 (manual-row contract from migration 011)
- **Can run in parallel with:** 104–108, 150

## Goal
Add named write tools to the MCP server so Claude can edit data in a session, always as the owner through RLS.

## Context (read only these)
- mcp-server/server.py, mcp-server/supa.py
- supabase/migrations/003_owner_rls.sql, 004_cash_usd.sql (grants), 005 (rules, tags, transaction_tags), 006 (fx_rates), 011 (from 083: manual rows)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Tools: `set_merchant_category(merchant_id, category_id)`, `add_rule(pattern, category_id, priority)`, `edit_rule(id, …)`, `add_manual_transaction(...)` and `edit_manual_transaction(id, ...)` (exactly the columns migration 011 grants), `tag_transaction(transaction_id, tag_id)`, `untag_transaction(...)`, `set_rate(month, egp_per_usd)` (source `manual`).
- [ ] Each tool validates inputs like 098 and returns the changed row(s) so Claude can show what happened.
- [ ] No delete tool except `untag_transaction` and editing a rule; no tool writes `source`, `id`, or SMS-only columns.
- [ ] Tool descriptions say "ask the user before calling" for every write tool.
- [ ] A DB rejection (RLS, constraint) comes back as `isError: true` with Supabase's message.
- [ ] Tests pass: `python3 -I -m py_compile mcp-server/server.py`
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Feature tools (142), statement import (165).
- Any migration.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
