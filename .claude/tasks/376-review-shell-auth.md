# 376 — Review stores, i18n, login and shell

- **Role:** reviewer
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 375
- **Can run in parallel with:** none

## Goal
Security and UX review of tasks 372–375 (login is security-sensitive).

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/372-*.md to 375-*.md
- docs/ARCHITECTURE.md → Security

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 372–375 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: no email enumeration, `?code=` handled once, no session or token logged or stored in Zustand, test helpers never ship in `dist/`.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
