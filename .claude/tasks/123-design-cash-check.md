# 123 — Design: cash check

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design inside the approved system)
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** 082 (approved manual transaction dialog)
- **Can run in parallel with:** other design tasks 120–125, 151; any build task (writes only its design folder)

## Goal
Design the cash check (flag `cash_check`): ATM withdrawals minus recorded cash expenses = unaccounted cash, with prompts like "EGP 400 from Thursday's ATM not logged yet" (made-up) and a one-tap "log it" that opens the manual transaction dialog prefilled. The user approves before any build task that depends on it.

## Context (read only these)
- docs/design/dashboard/DESIGN.md
- .claude/skills/ui-ux-first/SKILL.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `docs/design/cash-check/DESIGN.md` + clickable prototype, 375 px and 1280 px, RTL, light/dark, empty/loading/error states.
- [ ] Allocation rule shown in words (oldest withdrawal first) and how far back it looks.
- [ ] "Mark as spent / ignore" behaviour, if any, without new tables unless justified.
- [ ] States what the screen does when its flag is off (nothing shown) and names the flag.
- [ ] User approval recorded in Result.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code in web/.

## Result
Files: docs/design/cash-check/DESIGN.md, docs/design/cash-check/prototype.html. Overview card `cash_check` (flag off = nothing shown, no query). Rule: match cash expenses oldest-first to the oldest withdrawal with money left, on or before the expense date; match window 90 days, show withdrawals of the last 30. "Log it" opens the 082 dialog prefilled (Cash expense, Cash, remainder, withdrawal date, "Cash, not itemised", category required). No persistent ignore (would need a table; not justified). No new tables.
Checked: prototype script syntax, allocation self-check (node, made-up numbers), headless Chrome render at 1280 AR light. Needs human click-through: 375 width, light/dark per state, keyboard, dialog.
Approval: NOT recorded. Awaiting the owner; the delegation note came from an agent, not the owner.

- 2026-11-29 manager: approval recorded by the manager from the owner's words relayed in the manager brief (2026-11-29): "continue until you finish everything, don't wait for my approval or review". Open-question defaults in DESIGN.md stand; owner may revisit.
