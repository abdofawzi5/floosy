# 211 — UI audit: prioritised AUDIT.md

- **Role:** designer
- **Complexity:** normal   → model: sonnet (synthesis)
- **Status:** done
- **Depends on:** 209, 210
- **Can run in parallel with:** none

## Goal
Merge audits A and B into one prioritised `docs/design/ui-audit/AUDIT.md`.

## Context (read only these)
- docs/design/ui-audit/screens-a.md, screens-b.md, .claude/skills/ui-ux-standards/

## Acceptance criteria
- [ ] Top 10 issues first; then P0–P3 tables (issue, screens, standard broken, fix, shared component affected).
- [ ] Cross-screen themes (spacing, type, colour, states, RTL, a11y) called out once, not per screen.
- [ ] Shows which fixes are token/shared-component level vs screen level (input for the build split).
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Redesign proposals (212).

## Result
Wrote docs/design/ui-audit/AUDIT.md: top 10, themes, build split (token/shared/screen), P1/P2/P3 tables, duplicates table, needs-a-browser list. Deduped A and B by ID. Checked by cross-reading both inputs; no code touched, nothing rendered. Left: browser verification list; 212 decides token and hero choices.
