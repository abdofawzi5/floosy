# 315 — Review: Overview KPI row and tag card

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 314
- **Can run in parallel with:** 309–313

## Goal
Read-only review of the diff from tasks 303–308 and 314.

## Context (read only these)
- .claude/tasks/303 to 308, docs/design/overview-kpis/DESIGN.md, `git diff` of those commits

## Acceptance criteria
- [ ] Checks: one component per UI element (no copy of KPI card or ranked list), no screen text inside components, `code-quality` checklist, smallest change, no dead code.
- [ ] Data correctness: KPI formulas match design; tag rows filtered like `v_spending`; USD conversion; no number shown twice.
- [ ] Privacy: no real bank data in tests/docs.
- [ ] Findings listed by severity (critical / should / nit) in Result; critical ones go back to the executor.

## Out of scope
- Editing code.

## Result
Status: done (changes requested, then fixed). Written by the main session from the reviewer's report, because the reviewer's own write did not land.

Findings (1 major, 5 minor, 0 critical); suite 341 pass:
1. MAJOR: Salary KPI linked to `#transactions?kind=salary`, which Transactions ignores. Fixed: link removed.
2. Minor: tag read `.limit(5000)` hits the 1000-row PostgREST cap. Fixed: paged `tagRowsOf()` with `.range()`.
3. Minor: "All tags" went to `#settings`. Fixed: `#settings?tab=tags`.
4. Minor: `k_fix_h` split used a different pattern. Fixed: control-char split.
5. Minor: `tag_alt` duplicated `drill`. Fixed: deleted.
6. Minor: the design's "No data" KPI state never renders, because the whole-screen empty state shows first. Accepted as is (no code change).
Fixes are recorded in task 308's Result, "Fixes after review (315)".
