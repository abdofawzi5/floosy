# 318 — Review: Report page

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 317
- **Can run in parallel with:** none

## Goal
Read-only review of the diff from tasks 309–313 and 317.

## Context (read only these)
- .claude/tasks/309–313, docs/design/report/DESIGN.md, `git diff` of those commits

## Acceptance criteria
- [ ] One component per UI element: date range, combobox multiple, bar chart, KPI card, ranked list each exist once; the pace chart and single combobox unchanged in behaviour.
- [ ] Data: Cairo day edges, OR/AND filter rule, paging completeness, USD per-month conversion, v_spending-equivalent filter.
- [ ] No schema/RLS/grant change slipped in; `code-quality` checklist; smallest change.
- [ ] Findings by severity in Result; critical ones go back to the executor.

## Out of scope
- Editing code.

## Result
