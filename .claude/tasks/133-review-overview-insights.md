# 133 — Review: Overview insight cards

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff)
- **Status:** done (reviewed 2026-11-29)
- **Depends on:** 132
- **Can run in parallel with:** 135–141

## Goal
Review 130–132. Read-only.

## Context (read only these)
- web/screens/overview-insights.js, left-today.js, usd-view.js, heatmap*.js, overview.js diff
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: calc correctness (money, Cairo dates), flags gate imports and queries, a11y, no innerHTML.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Reviewed 130-132 (read-only). Checked: left-today-calc, heatmap-calc, overview-calc selfChecks pass; flag gate (isOn before dynamic import, usd-view query only when flag on); Cairo day/month via Intl Africa/Cairo; no innerHTML/inline style (bar width via style.setProperty, CSP-safe); i18n en/ar present; made-up data only.
No critical. No major.
Minor:
- usd-view.js chip `title` tooltip not keyboard reachable (known; footnote repeats the text, acceptable).
- heatmap.js:30 amounts hard-coded "EGP n" and not wrapped in bidi(); in Arabic the order can flip, and the card stays EGP while the page is in USD mode (no conversion without a rate: correct, but say so or use bidi()).
- heatmap.js:37 `month === ctx.today.slice(0,7)` is redundant with `d === ...` only needing isCur; use ctx.isCur.
- heatmap.js:26 closed month taken from rows[0]; pass the month in ctx instead (overview already has it).
- left-today.js meter has role="img" with a label but no value; add the percent to aria-label.
- overview.js: mountInsights().then has no catch; isOn throws on an unknown flag (not reachable today).
Needs human click-through: cards render, heatmap toggle/selection, RTL layout.
