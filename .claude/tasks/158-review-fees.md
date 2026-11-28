# 158 — Review: fees parser and card

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff)
- **Status:** todo
- **Depends on:** 157
- **Can run in parallel with:** 159

## Goal
Review 152 and 157 together. Read-only.

## Context (read only these)
- mac-sync/parse.py diff, web/screens/fees.js
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: patterns cannot swallow other kinds; card correct and gated.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
