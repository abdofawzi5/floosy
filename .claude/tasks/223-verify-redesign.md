# 223 — Verify: redesign wave

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (many criteria across screens)
- **Status:** done
- **Depends on:** 222 (no open critical/major)
- **Can run in parallel with:** none
- **Owner approval:** Owner checks the redesign on the live site.

## Goal
Pass/fail of 213–221; owner visual check on the live site.

## Context (read only these)
- .claude/tasks/213-*.md … 221-*.md, docs/design/ui-audit/AUDIT.md

## Acceptance criteria
- [x] Every criterion marked pass/fail with evidence.
- [x] Owner visual check recorded as an owner step.
- [x] Tests pass: `node --test web/tests/`
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Fixing anything.

## Result
**Verdict: PASS on everything checkable now; visual match owner-pending (nothing deployed).**
Checked: `node --test web/tests/` 160/160 pass; `python3 -I -m unittest discover mac-sync/tests` 34 OK. Greps over web/ (excl. vendor, tests): no `<select>`, no `innerHTML`, no `style=`; only CSSOM `style.background` for a palette swatch (color-field.js:34, CSP-safe); no hex colours in screens/dialogs/ui.js; no gradient in CSS; `prefers-reduced-motion` in tokens.css and style.css; skip link index.html:14; `<main>` has no aria-live (index.html:66); groupMerchants/groupKey and sub-group-calc gone with no stale refs. Contrast test (221): 29 pairs x light/dark pass.
Per task: 213 PASS (tokens, reduced motion, AA contrast); 214 PASS (shared components, shared-components.test); 215-220 PASS code/tests (shared components only, smoke covers screens); 221 PASS; 222 fixes confirmed (review drafts module scope, dead CSS removed). Visual-match criteria of 213-220: owner-pending.
Known open (not blockers): raw errors partly open (222 P1-2); undo on Review deferred by owner; comparison chip compares whole months; Regret title "Marked not worth it" needs owner confirm; delete button is outline danger style; day total sums loaded rows only; RTL layout untested in node.
**Owner steps on live site:** (1) Light and dark: Overview hero (no green fill), cards, chips, focus ring, toast, dialog; compare to docs/design/redesign prototype. (2) EN and AR (RTL): Settings tabs arrow keys, disclosure chevrons, tables, Transactions chips and Filters sheet, Login. (3) Overview: Latest bank SMS cue, Where it went top 5 + Other, pace chart table twin. (4) Transactions: filters, hash state, delete then Undo (check insert grants). (5) Subscriptions: What you pay table, yearly note, logos/links. (6) Review: compact rows, category combobox with search, Make a rule. (7) Settings: inline icon picker, default currency combobox, rates table. (8) Login: focus, sending state, language/theme under divider; sign-out reachable on mobile. (9) Feature cards: check-in dots text, regret wording. (10) Reduced-motion OS setting.
