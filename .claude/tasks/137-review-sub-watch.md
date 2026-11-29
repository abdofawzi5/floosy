# 137 — Review: subscription watch

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff)
- **Status:** done (approved, no open critical/major)
- **Depends on:** 136
- **Can run in parallel with:** 138–141

## Goal
Review 135–136. Read-only.

## Context (read only these)
- web/screens/sub-watch*.js, subscriptions.js diff
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: gap/price logic edge cases, flag gating, a11y, no innerHTML.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
Reviewed sub-watch.js, sub-watch-calc.js, subscriptions.js diff, 136 CSS block. No critical, no major. No innerHTML/inline style; flag gating correct (host empty, no query when off; no query when no ids); en/ar keys match; privacy clean (made-up selfCheck data).
- minor: sub-watch.js:~30 local `chip()` duplicates ui.js private `chipEl` (and subscriptions.js builds raw chip spans). Export one generic chip from ui.js and reuse.
- minor: sub-watch-calc.js:11 `pct()` divides by previous_price; 0 gives Infinity. Guard `previous_price > 0` in `rose`.
- minor: sub-watch.js:~55 `.in('merchant_id', ids)` with many ids can exceed URL length; also two subs sharing a merchant_id collapse in `subOf` (last wins). Batch ids / map to list.
- minor: stateError called with `body: ' '` hack; give it real text or make body optional.
- minor: dismissed Set is module-level, so dismissals persist across screen navigation until reload (matches copy "until reload page").
- known/accepted: worth_it null, icon stand-ins ('sub' for back), single-page 1000-row query.
Needs human click-through: dismiss focus, RTL layout, flag off/on.
