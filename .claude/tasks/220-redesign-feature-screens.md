# 220 — Redesign build: remaining feature screens and login

- **Role:** executor
- **Complexity:** normal   → model: sonnet (build from approved design)
- **Status:** done
- **Depends on:** 214
- **Can run in parallel with:** see 215

## Goal
Apply the approved design to check-in, cash check, fees, heatmap, left-today, letter, regret, USD view and login.
Scope from 212: shared card/notice/meter/stateError/field/moneyNode on each feature screen, neutral wording (owner to confirm "Worth it?" for Regret), check-in dots with text; Login as drawn in the prototype (field, autofocus, sending state, focus to result, language and theme switches under a divider).

## Context (read only these)
- docs/design/redesign/DESIGN.md + prototype (approved), docs/design/ui-audit/AUDIT.md, .claude/skills/ui-ux-standards/
- CLAUDE.md "one component per UI element"; ARCHITECTURE Rendering rule and CSP (no inline styles)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.
- web/screens/{checkin*,cash-check,fees,heatmap,left-today,letter,regret,usd-view}.js, web/login.js

## Acceptance criteria
- [ ] Matches the prototype in light/dark and EN/AR; EN and AR strings in tables.
- [ ] Uses only shared components and tokens; no new hard-coded colours or sizes.
- [ ] Tests pass: `node --test web/tests/` (incl. the 188 smoke test)
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Other screens; data/DB changes.

## Result

Files: web/screens/{checkin,cash-check,fees,heatmap,left-today,letter,regret,usd-view}.js, web/login.js, web/ui.js (card gets a `cls` option), web/style.css (`.login-tools` divider only).
- Feature cards use shared card, notice, meter, chipOf, moneyNode, dataTable, disclosure, stateError/stateEmpty/stateLoading; no local bars, banners or chips left. Errors have Try again.
- Check-in: pageHeader, card, notice, stateEmpty; dots hidden from assistive tech and a text line "Reviewed/Changed/Skipped: n" added under them.
- Login: shared `field` (visible label, error with icon), focus to the email field on first paint and after a failure, to "Check your email" after success (not on language/theme switch), "Sending…" state, language/theme switches in a divider block under the form inside the card.
- Neutral wording: Regret card title now "Marked not worth it" (owner to confirm); left-today over-budget line is a warning, not an error.
- Checked: `node --test web/tests/` 76 pass; `node --check` on each file. Insight cards are not rendered by the smoke test (they need flags and db), so not run in a browser.
- Left: visual check in light/dark and EN/AR in a browser; cash-check/heatmap/fees/ci CSS blocks still carry old rules (unused `.bar`, `.trk`, `.cc-item .ic`) for a cleanup task.
