# 150 — Investigate: which bank and FX fees the SMS show

- **Role:** executor
- **Complexity:** normal   → model: sonnet (reads real SMS locally; privacy-sensitive analysis)
- **Status:** todo
- **Depends on:** none
- **Can run in parallel with:** 097–149 (read-only, local)

## Goal
Find out what fee and foreign-transaction cost information the CIB/HSBC SMS contain and what mac-sync/parse.py misses today. Output only masked shapes and counts.

## Context (read only these)
- mac-sync/parse.py (the `__main__` unmatched report), mac-sync/dump.py
- .claude/tasks/041 Status note (USD SMS carry no rate)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Runs locally only (`python3 -I mac-sync/dump.py` then `parse.py` unmatched report or a scratchpad script); nothing written into the repo except this task's Result.
- [ ] Result lists fee-like message shapes with every digit → `#`, merchant/card text removed, plus counts per shape and bank; whether a fee is a separate SMS, part of a charge SMS, or absent.
- [ ] Result states whether FX costs can be computed (needs bank EGP amount vs API rate) or not, and proposes: new kind `fee` vs a field on existing rows vs not possible.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Parser changes.
- Copying real SMS anywhere (including the scratchpad beyond the session).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- Fees count in spending totals AND get their own card. If 150 finds no SMS that shows FX costs, show bank fees only and say so on the card.
