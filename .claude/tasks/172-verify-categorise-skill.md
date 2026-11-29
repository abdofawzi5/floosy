# 172 — Verify: categorise skill

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done (live run blocked: owner step)
- **Depends on:** 171, 103
- **Can run in parallel with:** any

## Goal
Check 171 criteria with one live run on a few uncategorised merchants (user approves).

## Context (read only these)
- .claude/tasks/171
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
Verdict: PASS on all criteria offline. Live run BLOCKED (owner step: `python3 -I mcp-server/login.py`, then a live run on a few uncategorised merchants with user approval). Status set to "done (live run blocked: owner step)" per owner instruction, 2026-11-29 re-verify.

Re-verify 2026-11-29 (after 171 follow-up fix):
1. `list_transactions` (mcp-server/server.py L89-100) returns the merchant as `merchant_id` (text, the merchant name key; the same key `search_transactions` ilikes). There is no separate `merchant` field; SKILL.md step 4 does not name the field, so the executor reads `merchant_id`. Limit: default 100, max 500, 1-500 enforced by `_limit` (L52-56) and the schema `LIMIT` (L472). Step 4 works: raise `limit` to 500 or filter by month/category; partial coverage must be stated, as the step already says. PASS by code and text. Live: blocked.
2. Explicit yes before any write: PASS by text (SKILL.md steps 6-7, Rules). Live: blocked.
3. Over-match check before asking: PASS by text now. `re:` rules are tested locally on `list_transactions` names (case-insensitive, unanchored, like `~*`); `search_transactions` only for plain substrings. Live check of hits not run.
4. Made-up data only: PASS. SKILL.md examples (Cafe Nile, Mart A, Mart B) are made up; no real SMS, amounts, merchants or card numbers in SKILL.md or this file.
5. edit_rule permission error (019 not applied): PASS by text and code (supa.py L60 message, server.py L457-472 isError, SKILL.md "If a write fails"). tests/test_server.py L145-155 covers it. Live: blocked.

Offline checks run (2026-11-29): `python3 -I -m unittest discover -s mcp-server/tests` gives 36 tests OK. `python3 -I mcp-server/test_write_tools.py` gives 10 tests OK. server.py parses. mcp-server/session.json absent (no live call made, no network write).

Open critical findings: none. Minor: SKILL.md step 4 could name the field `merchant_id` explicitly (optional, not a criterion).
