# 167 — Review: statement import tools and skill

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (writes bank data; never below sonnet)
- **Status:** done (no open critical)
- **Depends on:** 166
- **Can run in parallel with:** 169–172

## Goal
Review 165–166. Read-only.

## Context (read only these)
- mcp-server diff, statement_match.py, tests, the skill, .gitignore
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: matching edge cases, idempotency, validation, privacy rules in the skill.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Reviewed 165-166 against migration 016. Unit tests: 36 OK (tests/), 10 OK (test_write_tools.py). imports/ is git-ignored; nothing in imports/ read. Test data made up.
Critical: none. Major: none.
Minor:
1. server.py match_statement_rows: `limit 500` on v_transactions, no order; a dense range truncates silently and rows read as "new". Fix: warn when 500 rows return.
2. SKILL.md step 2: a hash ref from date+amount+description collides for two identical same-day lines; the whole import call is then rejected ("ref repeated"). Fix: add a line-number suffix.
3. server.py import_statement_rows: statement_ref is bank-scoped, so the same ref on two accounts of one bank counts as a duplicate. Doc note only.
4. description has no control-character check (DB allows them).
Verified OK: validation of all rows before any write, row-numbered errors, unknown keys refused, kind enum and ref format match 016, bank/source/id/batch set server-side, ASK gate in tool text and skill step 5, idempotent via on_conflict+ignore-duplicates, undo is batch-only RPC with uuid check, supa prefer optional with unchanged default.
