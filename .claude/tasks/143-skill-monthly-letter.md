# 143 — Project skill: write the monthly letter

- **Role:** executor
- **Complexity:** normal   → model: sonnet (prompt that steers Claude's behaviour)
- **Status:** todo
- **Depends on:** 142, 124 (approved: language and tone)
- **Can run in parallel with:** 144

## Goal
Write `.claude/skills/monthly-letter/SKILL.md`: how Claude, in a session, writes the month letter from `letter_inputs` and stores it with `store_letter`. No API key in the web app; the letter is written only in a session.

## Context (read only these)
- .claude/skills/grill-me/SKILL.md (skill format)
- docs/design/monthly-letter/DESIGN.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Steps: check flag `letter`; call `letter_inputs`; write plain language (what changed, what grew, one suggestion), languages per design; show the draft; store only after the user says yes.
- [ ] Never quotes SMS text, card numbers or merchant ids beyond display names; numbers rounded.
- [ ] Trigger phrase matches the web empty state.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Decided with the user (2026-11-29)
- The monthly letter is written in the app's current language at generation time (EN or AR); store the language with the letter.
