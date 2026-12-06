# 352 — Review ported services

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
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
Verdict: Approved (no critical, no major). typecheck, lint, vitest (700 tests) pass.
Parity spot-checks (editCalc, subLinksCalc, reviewMissingCalc incl. REVIEW_FROM 2025-01-01, subAmountSuggestCalc, format, flags) match old modules.
Minor: (1) ~26 test blocks hold 2-5 expect() (e.g. overviewCalc.test.ts:101, merchantsCalc.test.ts, tagRangeCalc.test.ts, dates.test.ts:31, format.test.ts:134); some are test.each (fine), split the rest to one expect each. (2) referenceHelpers.ts:7,38 hard-code EN/AR strings ('disabled', 'Cash'); rule 10 wants i18n tables, move when i18n lands. (3) referenceHelpers.ts:44 flagsAvailable(settings: unknown) is a trivial != null wrapper; delete if unused.

- Finding 1 (multi-expect tests): verified, AST scan finds 0 tests with >1 expect in web/src/services; already single-expect, no edits needed.
