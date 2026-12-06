# 344 — Review foundation (scaffold, CSP, types, auth, query setup)

- **Role:** reviewer
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 339, 343
- **Can run in parallel with:** 350, 351

## Goal
Security-focused review of tasks 338–343: CSP, auth flow, client boundary, secrets, CI and deploy.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/338-*.md to 343-*.md
- docs/ARCHITECTURE.md → Security

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 338–343 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: no secret or token in `web/`, CSP header matches the approved option, deploy still uploads only `web/`, PKCE flow unchanged.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
