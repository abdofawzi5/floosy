# 124 — Design: monthly letter

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design inside the approved system)
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** 104 (approved)
- **Can run in parallel with:** other design tasks 120–125, 151; any build task (writes only its design folder)

## Goal
Design how the app shows the stored monthly letter (flag `letter`): plain-language month summary (what changed, what grew, one suggestion), month switcher, and the empty state ("ask Claude to write it" with the exact phrase from the skill). The user approves before any build task that depends on it.

## Context (read only these)
- docs/design/dashboard/DESIGN.md
- .claude/skills/ui-ux-first/SKILL.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `docs/design/monthly-letter/DESIGN.md` + clickable prototype, 375 px and 1280 px, RTL, light/dark, empty/loading/error states.
- [ ] Language behaviour (EN, AR or both) per the user's answer.
- [ ] States what the screen does when its flag is off (nothing shown) and names the flag.
- [ ] User approval recorded in Result.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code in web/.

## Result
Done 2026-11-29. Added `docs/design/monthly-letter/DESIGN.md` and `prototype.html` (states: normal EN/AR letter, empty, current-month, loading, error, flag off; light/dark; RTL). Checked: prototype JS `node --check` only; needs a human click-through at 375 px and 1280 px. Approval: approved by delegation 2026-11-29 (owner waived review). Flag `letter`; flag off renders nothing. Language and tone, and the trigger phrase ("Write my monthly letter for November 2026" / Arabic form), decided in DESIGN.md; 143 must match the phrase.

## Decided with the user (2026-11-29)
- The monthly letter is written in the app's current language at generation time (EN or AR); store the language with the letter.
