# 152 — Mac sync: parse fee SMS (made-up samples)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (parser change feeding ingest())
- **Status:** done
- **Depends on:** 151 (approved decision)
- **Can run in parallel with:** 153, 154

## Goal
Add fee patterns to mac-sync/parse.py per the 151 decision, with unit tests from made-up samples.

## Context (read only these)
- mac-sync/parse.py
- mac-sync/sync.py (row building only)
- .claude/tasks/151 Result
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] New patterns return the agreed kind/fields; existing kinds unchanged (all existing tests still pass).
- [ ] `mac-sync/tests/test_parse_fees.py` with invented messages only (fake amounts, fake card 0000-style digits).
- [ ] If a new kind is introduced: the live sync must NOT be run with it until 156 is applied (a kind not allowed by the DB makes ingest fail). Result says so; `--dry-run` used for checks.
- [ ] Tests pass: `python3 -I -m unittest discover -s mac-sync/tests`
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- ingest().
- Web.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
Files: mac-sync/parse.py (new FEE regex; parse() returns `fee_egp`, float or None, only for `charge`), mac-sync/tests/test_parse_fees.py (5 tests, made-up samples). No new kind, so no 156 dependency; live sync unaffected (parse() just has an extra key).
Proof fee is not added: test charges EGP 1,200.00 with and without the fee text; `amt` is 1200.0 in both, fee_egp 45.5 vs None.
Checks: `python3 -I -m unittest discover -s mac-sync/tests` all pass. Shape 2 (instalment SMS) NOT parsed (optional stretch, skipped).
**For task 153/sync.py (not edited here):** sync.py row building (~line 96, dict with currency/amount/merchant_id/date/ts) must add `'fee_egp': r.get('fee_egp')` to the transaction row, and ingest() must accept and insert `fee_egp` once migration 018 adds the column. Until then sync.py ignores the field.
