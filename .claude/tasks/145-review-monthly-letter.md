# 145 — Review: monthly letter path (tools, skill, card)

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff touching owner writes)
- **Status:** todo
- **Depends on:** 142, 143, 144
- **Can run in parallel with:** 147–149

## Goal
Review 142–144. Read-only.

## Context (read only these)
- mcp-server/ diff, .claude/skills/monthly-letter/SKILL.md, web/screens/letter.js
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: no sensitive data leaks into letter inputs; approval step in skill; validation in tools; card renders safely.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
