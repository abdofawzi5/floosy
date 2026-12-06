# 353 — Verify ported services

- **Role:** verifier
- **Complexity:** simple   → model: haiku (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 352
- **Can run in parallel with:** 354

## Goal
Pass/fail of tasks 346–351 against their acceptance criteria.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/346-*.md to 352-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 346–351 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
**Verdict: FAIL** (services scope; Status left `todo`). Not edited: code, tasks 346–352 status.

Evidence: `cd web && npx vitest run src/services` → 39 files, 703 tests pass. `npx eslint src/services` → exit 0 (includes `vitest/max-expects: 1`). `tsc --noEmit` → 0 errors in `src/services`. Build not run (repo-wide, out of this scope; components in progress).

Per task (criteria checked):
- **346 FAIL.** Files present; no DOM/React/Supabase imports; tests pass. Money: `format.ts:11` uses fixed `Intl.NumberFormat('en-US')`, criterion asks for the active locale (deviation listed in Result, not accepted as a pass).
- **347 FAIL.** 9 files present; `chartTrendCalc.ts`, `heatmapCalc.ts`, `leftTodayCalc.ts`, `cashCheckCalc.ts` import no `types/domain` types (criterion: typed with domain.ts). Parity tests pass.
- **348 FAIL.** 6 files present; amount rule verified (`subLinksCalc.test.ts:29` "the amount only identifies the charge"); `REVIEW_FROM` 2025-01-01 present. `subSummaryCalc.ts` defines local `Plan`/`Cost` and imports no domain types.
- **349 FAIL.** 6 files present; `editCalc.test.ts` covers frozen fields, rate rules (6 tests). `tagRangeCalc.ts` defines its own `TagRange`, not in domain.ts.
- **350 PASS** on services criteria: Arrange/Act/Assert present; zero `setTimeout`/`sleep` in tests; `max-expects: 1` lint passes; Arabic (`textSearch.test.ts`, `format.test.ts`) and `largestRemainder` (5 tests) covered; `validDay` test.fails gone. Build not verified.
- **351 PASS** on services criteria: same checks as 350; subscription/misc tests present. Build not verified.
- **352 FAIL.** Review says no critical/major: confirmed (none open). But criterion "spot-check at least one function per file" is unmet: Result lists ~6 spot checks across about 30 files. Its minor #1 (multi-expect) is stale: lint enforces max 1 and my scan finds 0 multi-expect blocks.

Fixes needed: 346 money locale (or amend the criterion); 347/348/349 domain.ts typing for listed files; 352 re-review or amend the per-file criterion. Then re-verify. Owner decides statuses for 346–352; none set to done here.
