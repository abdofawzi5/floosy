# 151 — Design: bank and FX fees view (and data decision)

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design + user decision)
- **Status:** approved by delegation 2026-11-29 (owner waived review)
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
Files: docs/design/fees/DESIGN.md, docs/design/fees/prototype.html. Checked: `node --check` on the prototype script; made-up data only. No browser: human click-through at 375/1280, RTL, light/dark advised.
**Decision for 152-159:** no `fee` kind (no fee-only SMS exist). Migration 018 IS needed but only as a nullable `fee_egp` column on `transactions` plus `fees_egp` in `v_monthly_totals`; no kind-check change. 153-156 are NOT dropped; read "fee kind" in their titles as "fee column". Fee is already inside the charge amount, so `fee_egp` is NOT added again to Spent (card labelled "Included in Spent"); 152/153 must prove this with a made-up sample test. 152 parses shape 1 (2 messages); instalment SMS parsing is optional stretch. Card states FX costs are not visible. Flag `fees` off = no UI, no query.

## Decided with the user (2026-11-29)
- Fees count in spending totals AND get their own card. If 150 finds no SMS that shows FX costs, show bank fees only and say so on the card.
