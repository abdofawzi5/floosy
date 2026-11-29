# 125 — Design: date-range tags

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design inside the approved system)
- **Status:** approved by delegation 2026-11-29 (owner waived review)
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
Designed in `docs/design/date-range-tags/` (DESIGN.md, prototype.html, drange.css, drange.js). Covers Tags dialog date range (native date inputs, validation, overlap allowed with notice, edit-impact warning, clear dates), row status chips, tag chip outside-range warning, transaction-dialog suggestion, flag-off behaviour (`trip_tags`: everything date-related hidden, dates kept), states, RTL, 375/1280, light/dark. Defaults chosen are listed in DESIGN.md "Decisions". Checked: node --check, headless Chrome screenshots. Needs human click-through: date keyboard entry, picker in RTL, flag-off and error states. Approval: by delegation 2026-11-29 (owner waived review); not seen by the user, manager to record in DESIGN.md.

- Manager note 2026-11-29: approval recorded by delegation. Owner: "continue until you finish everything, don't wait for my approval or review".
