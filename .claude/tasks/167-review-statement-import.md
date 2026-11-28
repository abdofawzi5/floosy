# 167 — Review: statement import tools and skill

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (writes bank data; never below sonnet)
- **Status:** todo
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
