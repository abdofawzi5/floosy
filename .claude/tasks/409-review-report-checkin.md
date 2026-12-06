# 409 — Review Report and Check-in

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 408
- **Can run in parallel with:** 383, 389, 394, 399, 404, 415

## Goal
Review tasks 406–408.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/406-*.md to 408-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 406–408 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Note (manager)
- 407 dropped the per-category bar colour in the regret list because `RankList` lacks a colour option. Per CLAUDE.md, the fix is a `color` option on `RankList`, not a fork. Flag it if still missing.
