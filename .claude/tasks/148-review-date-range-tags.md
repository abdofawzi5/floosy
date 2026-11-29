# 148 — Review: date-range tags

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff)
- **Status:** todo
- **Depends on:** 147
- **Can run in parallel with:** 149

## Goal
Review 147. Read-only.

## Context (read only these)
- web/screens/settings-tags.js diff
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: validation, dates in Cairo, flag gating, a11y.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Review result (2026-11-29)
Status: reviewed. No open critical.
- MAJOR web/ui.js:~163 `tagToggles` destructures `chipOpts` but calls `tagChip(g)`; fix: `tagChip(g, chipOpts?.(g))`. As is, ranged/outside never render (147b dead).
- MAJOR web/screens/settings-tags.js:~100 new tag + range: tag insert OK then range fails -> dialog stays open with `edit=false`; resubmit inserts a second tag. Fix: after tag insert set `tag`/`edit` to the new row (or close and toast), retry only the range.
- MINOR settings-tags.js saveRange/`mine`: if a tag has several rows (list read per 118), edit shows first, Clear deletes only that one. Fix: delete `.eq('tag_id')` on clear, or accept per 118.
- MINOR transaction-detail.js ar `sugg`: "هذه المشتريات" plural for one transaction; use "هذه المعاملة". ar `d_days` "{n} أيام" wrong for 11+.
- MINOR dialog rErr shows raw `error.message` (same as existing pattern).
- OK: inclusive Cairo logic (selfCheck passes, inclusive both ends, cairoDay/cairoToday Cairo tz), update only since/until (tag_id not updatable), flag off = no query (settings + detail), suggestion needs click (no auto-tag), no innerHTML/inline style, en/ar strings present, made-up data only.
