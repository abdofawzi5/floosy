# 399 — Review Subscriptions

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 398
- **Can run in parallel with:** 383, 389, 394, 404, 409, 415

## Goal
Review tasks 396–398.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/396-*.md to 398-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 396–398 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: Brandfetch request contains only the stripped name; answer validated.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
