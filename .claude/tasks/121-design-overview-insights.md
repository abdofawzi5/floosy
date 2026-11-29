# 121 — Design: Overview insights: left to spend today, USD view, spending heatmap

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design inside the approved system)
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** 104 (approved)
- **Can run in parallel with:** other design tasks 120–125, 151; any build task (writes only its design folder)

## Goal
Design three Overview cards, each behind its own flag: left to spend today (`left_today`: remaining monthly budget ÷ days left incl. today), months in USD next to EGP using stored rates (`usd_view`, estimated-rate marking), and a calendar heatmap of daily spending with no-spend-day streaks (`heatmap`). The user approves before any build task that depends on it.

## Context (read only these)
- docs/design/dashboard/DESIGN.md
- .claude/skills/ui-ux-first/SKILL.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `docs/design/overview-insights/DESIGN.md` + clickable prototype, 375 px and 1280 px, RTL, light/dark, empty/loading/error states.
- [ ] Order of insight cards on Overview and how future cards (cash check, letter, regret, fees) join that list.
- [ ] Heatmap colour scale works for colour-blind users and has text values (table or tooltip).
- [ ] What "budget" means per the user's answer (sum of category budgets vs salary).
- [ ] States what the screen does when its flag is off (nothing shown) and names the flag.
- [ ] User approval recorded in Result.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code in web/.

## Result
Added docs/design/overview-insights/DESIGN.md and prototype.html (cards, flags left_today/usd_view/heatmap, states, EN/AR, light/dark). Approval: delegated 2026-11-29 (owner waived review); DESIGN.md and prototype approved. Checked: node --check on script only. Needs human click-through at 375/1280, RTL, dark.

## Decided with the user (2026-11-29)
- Left to spend today = sum of category monthly budgets minus this month's spending in those categories, divided by days left (today included). Categories without a budget are left out. No budgets set = the card shows how to set one.
