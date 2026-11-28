# 112 — Review: tabs component, Settings split, flags

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff)
- **Status:** todo
- **Depends on:** 111
- **Can run in parallel with:** 114–125

## Goal
Review 109–111. Read-only.

## Context (read only these)
- web/tabs.js, web/tabs.css, web/screens/settings*.js, web/data.js diff
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: accessibility of tabs (roles, keys, focus), no `innerHTML`, CSP-safe styles, no behaviour lost in the split, `isOn` does no network call.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
