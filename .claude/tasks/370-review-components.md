# 370 — Review theme and shared components

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 368, 369
- **Can run in parallel with:** none

## Goal
Review tasks 355–369 against the approved theme design and the UI rules.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- .claude/tasks/355-*.md to 369-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 355–369 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: exactly one component per control, no screen text or fetching in `src/components/`, tokens only, ui-ux-standards §10 boxes ticked.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
