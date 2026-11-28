# 123 — Design: cash check

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design inside the approved system)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
