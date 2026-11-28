# 151 — Design: bank and FX fees view (and data decision)

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design + user decision)
- **Status:** todo
- **Depends on:** 150
- **Can run in parallel with:** 120–125

## Goal
With 150's findings, design a fees card (flag `fees`): total fees by month and type, foreign-transaction costs if computable. Record the user's data decision (new kind `fee` or not; counted in spending totals or a separate bucket).

## Context (read only these)
- .claude/tasks/150-investigate-fee-sms.md Result
- docs/design/dashboard/DESIGN.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `docs/design/fees/DESIGN.md` + prototype (375/1280, RTL, light/dark).
- [ ] Data decision written for 152/153; if no DB change is needed, 153–156 are marked dropped in their Status.
- [ ] User approval recorded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- Fees count in spending totals AND get their own card. If 150 finds no SMS that shows FX costs, show bank fees only and say so on the card.
