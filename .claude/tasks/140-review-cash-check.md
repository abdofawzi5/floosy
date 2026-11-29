# 140 — Review: cash check

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (normal diff)
- **Status:** done (reviewed 2026-11-29)
- **Depends on:** 139
- **Can run in parallel with:** 141, 142

## Goal
Review 139. Read-only.

## Context (read only these)
- web/screens/cash-check*.js
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: allocation correctness, flag gating, a11y.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Findings (reviewer, 2026-11-29)
Verdict: no critical, no major. Calc selfCheck passes (node).
- Money: integer piastres, FIFO oldest-first, withdrawal on or before expense day, 90d match / 30d show, Cairo days via Intl en-CA Africa/Cairo. Correct. Null-EGP cash expenses excluded and surfaced as a notice.
- Flag gating: card imported only via INSIGHTS loader behind isOn('cash_check'); the query runs inside render(), so no import or query when off. Flag declared in web/data.js.
- CSP: no innerHTML, no style= attribute; bar width via CSSOM setProperty (same pattern as other screens).
- One-component: reuses manual-transaction dialog (prefill option added, not forked), bidi, chip, bar, notice. No local copy of a shared control.
- i18n: en and ar keys match; tr() falls back to en. Amounts wrapped in LTR spans.
- A11y: section labelled by h2, aria-live summary, 44px button with descriptive aria-label, icons aria-hidden.
- Privacy: only made-up data in selfCheck.
- minor: cash-check.js ar `sum_b` uses "سحوبات" for every n; wrong grammar for 1 (handled) and 11+ (use "سحبًا"). Cosmetic.
- minor: cash-check.js:51 summary region is aria-live but rendered once; harmless.
- minor: no browser click-through done (card render, Log it prefill, RTL layout): needs a human.
