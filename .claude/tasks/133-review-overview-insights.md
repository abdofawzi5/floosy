# 133 — Review: Overview insight cards

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff)
- **Status:** todo
- **Depends on:** 132
- **Can run in parallel with:** 135–141

## Goal
Review 130–132. Read-only.

## Context (read only these)
- web/screens/overview-insights.js, left-today.js, usd-view.js, heatmap*.js, overview.js diff
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: calc correctness (money, Cairo dates), flags gate imports and queries, a11y, no innerHTML.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
