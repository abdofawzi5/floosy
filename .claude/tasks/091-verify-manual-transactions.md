# 091 — Verify: add any transaction by hand

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria only)
- **Status:** todo
- **Depends on:** 090 (no open critical findings), 086
- **Can run in parallel with:** 096

## Goal
Pass/fail every acceptance criterion of 083, 084, 086, 087, 088.

## Context (read only these)
- .claude/tasks/083–088, .claude/tasks/090, docs/design/manual-transactions/DESIGN.md

## Acceptance criteria
- [ ] Each criterion marked pass/fail with evidence (command output or screen, made-up data only).
- [ ] Live: add one made-up row of each kind (one with a merchant and two tags, one foreign cash expense), edit, delete. A made-up USD row left pending gets a rate after `python3 -I mac-sync/sync.py`; a made-up EUR row left pending stays pending after the sync and takes a typed rate. Then delete the test rows. Do not write real amounts or ids into the Result.
- [ ] Verdict in Result.

## Out of scope
- Fixing anything.

## Result
<!-- Filled by the agent when done. -->
