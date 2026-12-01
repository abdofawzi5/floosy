# 210 — UI audit B: Review, Settings, insight cards, login and the rest

- **Role:** designer
- **Complexity:** normal   → model: sonnet (audit of one area)
- **Status:** done
- **Depends on:** 208
- **Can run in parallel with:** 209

## Goal
Audit the remaining screens against `.claude/skills/ui-ux-standards`.

## Context (read only these)
- .claude/skills/ui-ux-standards/
- web/screens/{review,review-groups,settings*,checkin*,cash-check,fees,heatmap,left-today,letter,regret,sub-watch,usd-view}.js, web/login.js, web/tabs.js, web/tabs.css, web/index.html
- Agents cannot sign in. Audit from code (screens, ui.js, style.css, tokens.css, i18n) and existing prototypes in docs/design/. Optionally render screens with the 188 stub harness. Use made-up examples only.
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `docs/design/ui-audit/screens-b.md`, same format as audit A.
- [ ] Lists duplicated UI separately.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Fixing anything; screens of audit A.

## Result
- Wrote `docs/design/ui-audit/screens-b.md` (only file written besides this task and the WORKLOG). Audit format: per screen a table with ID, checklist item, evidence (file:line), severity P0-P3, fix; shared findings (S) first; duplicated UI listed separately (D1-D15).
- Method: code read only (screens, ui.js, tabs, login, style.css, tokens.css, index.html) and `docs/design/review-groups`; two contrast values computed. Graphify query run first.
- Result: P0 0, P1 4, P2 29, P3 27. Top: no undo on bulk assign (Review), raw DB errors shown to the user, insight cards with no retry/loading, nested dialogs and backdrop data loss, whole-main live region.
- Not checked (needs a browser): chip contrast in dark and Arabic, 320px/200% zoom, screen reader output, focus order after redraws. Listed in the doc.
