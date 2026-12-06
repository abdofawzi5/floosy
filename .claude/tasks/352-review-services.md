# 352 — Review ported services

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 350, 351
- **Can run in parallel with:** 345

## Goal
Review tasks 346–351: parity with the old modules, single responsibility, types, test quality.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/346-*.md to 351-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 346–351 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Spot-check at least one function per file against the old module for behaviour drift.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
