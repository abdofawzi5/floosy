# 166 — Project skill: bank statement import, and the imports/ folder

- **Role:** executor
- **Complexity:** normal   → model: sonnet (privacy-critical workflow)
- **Status:** todo
- **Depends on:** 165
- **Can run in parallel with:** 169, 171

## Goal
Write `.claude/skills/statement-import/SKILL.md` and add `imports/` to .gitignore.

## Context (read only these)
- mcp-server tool list
- .gitignore
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Steps: user puts the PDF/CSV in `imports/`; Claude reads it locally, extracts rows, calls `match_statement_rows`, shows only new rows (date, amount, description) in a table, imports only the rows the user approves, reports counts.
- [ ] Rules: never commit or copy statements outside `imports/`; never paste statement content into docs, tests, commits or logs; delete nothing without asking.
- [ ] `imports/` in .gitignore; `git check-ignore imports/x.pdf` succeeds.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- Statement match window: ±3 days (same account, currency, amount). Each import is one batch with an id; a mistaken import can be undone as a whole batch (owner-only delete of statement rows by batch id). Single statement rows are not deletable one by one.
