# 421 — Final review of the whole migration

- **Role:** reviewer
- **Complexity:** complex   → model: opus (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 419, 420
- **Can run in parallel with:** none

## Goal
Whole-app review before the migration is closed: security, rules, consistency.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/ARCHITECTURE.md, CLAUDE.md
- web/src/, web/e2e/, web/vercel.json, .github/workflows/deploy.yml

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 338–420 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Explicit check: one component per control across `src/` (no duplicates), no logic in components/pages, every mutation invalidates only listed keys, no `any`/silencing `as`, CSP and secrets, deploy uploads only `web/`.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
