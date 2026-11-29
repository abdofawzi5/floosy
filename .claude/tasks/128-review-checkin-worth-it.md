# 128 — Review: check-in and worth-it

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff)
- **Status:** done (1 major)
- **Depends on:** 127
- **Can run in parallel with:** 131–136

## Goal
Review 126–127. Read-only.

## Context (read only these)
- web/screens/checkin*.js, regret.js, transaction-detail.js diff, app.js diff
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: flags gate UI and queries; writes only allowed columns; undo correct; streak logic edge cases (missed week, year boundary); a11y; no innerHTML.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Review result (reviewer, 2026-11-29)
Checked: checkin-calc selfCheck passes (node); week window Sat..Fri Cairo, streak (missed week, year boundary via date math), finish insert-then-update-on-23505 (no week_start upsert, matches grants), no innerHTML/inline style (regret.js uses CSSOM setProperty, CSP-safe), flag gating, en/ar tables, made-up data only.
- No critical.
- MAJOR: regret card not mounted in check-in summary. Task 127 AC line 20 says "check-in summary and Overview". Fix: in checkin.js summaryView, when worthOn, import('./regret.js') and append its render({today, rows, categories, M}) (needs a ctx; or give regret.render the month explicitly).
- MINOR: Rating filter + "See these in Transactions" drill, row chips in lists: no acceptance criterion in 126/127; optional follow-up.
- MINOR: transaction-detail.js (dialog) imports SPEND_KINDS from screens/checkin-calc.js; move the const to data.js or a shared module.
- MINOR: checkin-calc summary() counts a refund rated not-worth into notWorthEgp as positive; v_monthly_regret excludes refunds, so numbers disagree. Skip refunds there.
- MINOR: ratingToggle in card is not guarded by `busy`, so it can race with OK/Back; combobox change redraws the whole card (focus lost).
- MINOR: 126 AC says change category "merchant or override"; only override built. Arabic '{n} معاملات' has no plural forms. Friday-evening spend after an early Friday check-in is not covered.
- Needs human click-through: Network tab with flags off, RTL, 375px.
