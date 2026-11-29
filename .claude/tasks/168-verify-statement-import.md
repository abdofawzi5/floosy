# 168 — Verify: statement import end to end

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done (live import blocked: owner step)
- **Depends on:** 167 (no open critical), 164
- **Can run in parallel with:** 169–172

## Goal
Check 160, 165, 166 criteria. Live check: no made-up rows go into the live DB; the user runs one real import with the skill and confirms the new-row count matches what they approved.

## Context (read only these)
- .claude/tasks/160, 165–167
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail; user confirmation recorded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
- **Verdict: PASS** for every 160, 165, 166 criterion checked against code, task Results and tests. Live import: blocked, owner step (not run; no rows written).
- Checks run (2026-11-29): `python3 -I -m unittest discover -s mcp-server/tests` -> 37 OK. `python3 -I mcp-server/test_write_tools.py` -> 10 OK. `python3 -I mcp-server/server.py --check` -> redaction OK. `git check-ignore imports/x.pdf` -> matched by `.gitignore:12:imports/` (rc 0).
- Migration 016 (`supabase/migrations/016_statement_source.sql`), read in full:
  - Header states what changes, manual steps (none) and "ingest() not changed". PASS.
  - RLS: no new table. Owner insert policy uses `(select public.is_owner())`. `delete_statement_batch` is owner-checked, fails closed, revoked from anon and public, granted to authenticated only. Column grant is insert (statement_ref, statement_batch) only. PASS.
  - Source check is ('sms','manual','statement'). Statement shape: account not null, amount > 0, kind in the SMS kinds minus declined and cash_expense, statement_ref unique with bank prefix. PASS.
  - Id: a trigger sets 'stmt:' || gen_random_uuid(), not a column default. This departs from the wording of the criterion, and the header explains why (a column default cannot depend on source). Accepted.
  - Guard: statement rows are frozen except category, note, rate, worth_it. Batch-only undo, as decided by the owner. PASS.
  - Views unchanged. Statement rows count like SMS rows. v_review stays SMS-only (stated). sms_id null. PASS by text review of the header; the views themselves were not re-read in this run.
  - Applied live by 164 (md5 in 164 Result). Not re-queried here.
- Matcher (`mcp-server/statement_match.py`): same account (filtered in the tool), amount and currency, +-days (default 3), one transaction to at most one row, ties reported as ambiguous. Tests: 12 in test_statement_tools.py. PASS.
- Import (`server.py` import_statement_rows): validates every row before any write, row-numbered errors, kind enum, ref pattern, future date, amount > 0. Server sets source, bank, statement_ref and batch. on_conflict=statement_ref with ignore-duplicates, so a re-import is a no-op. Tests: reimport no-op, one batch id, rejects. PASS.
- Skill (`.claude/skills/statement-import/SKILL.md`): steps, approval gate, undo by batch only, rules (no commit, no copy out of imports/, no delete without asking). Skill does not read imports/. PASS.
- Privacy: the code, tests, skill and task Results use made-up samples only (e.g. CIB:0000, 'Cafe Nile', 'CIB:3f9a0c').
- Not verified: the live import (owner step: `python3 -I mcp-server/login.py`, then one real import with the skill, confirming the new-row count). Earlier minor review items 1 and 2 are fixed in the code (the 500-row refusal, line-number ref). Item 3 is documented. Item 4 (control characters in description) is still open, minor, not a criterion.

## Decided with the user (2026-11-29)
- Statement match window: ±3 days (same account, currency, amount). Each import is one batch with an id; a mistaken import can be undone as a whole batch (owner-only delete of statement rows by batch id). Single statement rows are not deletable one by one.
