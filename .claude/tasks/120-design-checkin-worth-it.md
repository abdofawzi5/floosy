# 120 — Design: weekly check-in and "worth it?" rating

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design inside the approved system)
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** 063 (approved dropdown), 104 (approved)
- **Can run in parallel with:** other design tasks 120–125, 151; any build task (writes only its design folder)

## Goal
Design a 5-minute weekly check-in (flag `checkin`): one card per transaction of the past week to confirm or fix category and tag in one tap, a streak, and a summary at the end; and the 👍/👎 "worth it?" rating (flag `worth_it`) inside the check-in, in transaction detail, and a monthly "regret spending" by category view. The user approves before any build task that depends on it.

## Context (read only these)
- docs/design/dashboard/DESIGN.md
- .claude/skills/ui-ux-first/SKILL.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `docs/design/checkin/DESIGN.md` + clickable prototype, 375 px and 1280 px, RTL, light/dark, empty/loading/error states.
- [ ] Entry point (Overview prompt and/or nav), card order, progress, skip/undo, resume after closing.
- [ ] Week definition (start day) stated, so 114 matches it.
- [ ] Where the regret view lives (check-in summary and one other place).
- [ ] States what the screen does when its flag is off (nothing shown) and names the flag.
- [ ] User approval recorded in Result.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code in web/.

## Result
Files: docs/design/checkin/{DESIGN.md, prototype.html, checkin.css, checkin.js}. Week starts Saturday (Cairo), matching 114/013. Checked: node --check, headless Chrome DOM dump (overview, cards, summary AR, error) and screenshots (375 dark, AR 1000px). Approval: approved by delegation 2026-11-29 (owner waived review); flows, rating, regret view approved. Needs human click-through: full flow on a touch device, screen reader, 375 px dark visual pass. Note: Settings features label for checkin should read "Weekly check-in" (104 prototype says Daily).
