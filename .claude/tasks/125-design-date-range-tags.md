# 125 — Design: date-range tags

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design inside the approved system)
- **Status:** todo
- **Depends on:** 104 (approved, Tags tab)
- **Can run in parallel with:** other design tasks 120–125, 151; any build task (writes only its design folder)

## Goal
Design adding a date range to a tag in Settings → Tags (flag `trip_tags`), e.g. "Dubai trip 5–10 Mar", and how range-tagged transactions look in lists. The user approves before any build task that depends on it.

## Context (read only these)
- docs/design/dashboard/DESIGN.md
- .claude/skills/ui-ux-first/SKILL.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `docs/design/date-range-tags/DESIGN.md` + clickable prototype, 375 px and 1280 px, RTL, light/dark, empty/loading/error states.
- [ ] Date-range input that works with keyboard and RTL; overlap and edit/delete states.
- [ ] States what the screen does when its flag is off (nothing shown) and names the flag.
- [ ] User approval recorded in Result.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code in web/.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
