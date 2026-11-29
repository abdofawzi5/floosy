# 145 — Review: monthly letter path (tools, skill, card)

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff touching owner writes)
- **Status:** done
- **Depends on:** 142, 143, 144
- **Can run in parallel with:** 147–149

## Goal
Review 142–144. Read-only.

## Context (read only these)
- mcp-server/ diff, .claude/skills/monthly-letter/SKILL.md, web/screens/letter.js
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: no sensitive data leaks into letter inputs; approval step in skill; validation in tools; card renders safely.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Review result (reviewer, 2026-11-29)
Checked 142 (server.py tools, tests), 143 (SKILL.md), 144 (letter.js, overview-insights line, CSS 144). Unit tests: 23 pass.
Critical: none. Major: none.
Minor:
- letter.js:30-31 `show()` has no stale-response guard; fast month switching can paint an older month's letter. Fix: keep a token, ignore results if month changed.
- server.py store_letter: control-char regex rejects \r (CRLF) and allows \x7f. Fix: normalise \r\n to \n before the check, extend range to \x7f.
- server.py store_letter: patch-then-post is not atomic (two concurrent calls could both post; unique key should make one fail cleanly). No future-month guard (web shows "not over yet" anyway). Acceptable.
- server.py edit_tag_range: with only one date given, since<=until against the stored value is left to the DB check; confirm 015 has that check.
- server.py letter_inputs: `v_monthly_totals select=*` is unbounded in columns; list columns to stay numbers-only if the view grows.
Verified OK: grants match (monthly_letters insert month,lang,body / update body; tag_ranges; settings.features; transactions.worth_it); every write tool carries ASK and tests assert it; _no_extra and enum/uuid/date/month validation; flag keys list of 11; body rendered via h(... text:) only (no innerHTML), paragraphs split; lang/dir set per row; flag gating through dynamic import in INSIGHTS (no import or query when off); en/ar strings complete with {m}/{d} interpolation; CSS uses logical props, no inline style; CSP untouched; skill triggers on the phrase (en+ar), asks before store_letter, stops if flag off, examples made-up.
