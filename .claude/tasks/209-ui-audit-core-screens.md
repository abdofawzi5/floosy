# 209 — UI audit A: Overview, Transactions, Subscriptions and their dialogs

- **Role:** designer
- **Complexity:** normal   → model: sonnet (audit of one area)
- **Status:** done
- **Depends on:** 208
- **Can run in parallel with:** 210

## Goal
Audit the core screens against `.claude/skills/ui-ux-standards` and write findings.

## Context (read only these)
- .claude/skills/ui-ux-standards/
- web/screens/{overview,overview-*,transactions,subscriptions}.js, web/dialogs/*, web/ui.js, web/style.css, web/tokens.css, web/combobox.js
- Agents cannot sign in. Audit from code (screens, ui.js, style.css, tokens.css, i18n) and existing prototypes in docs/design/. Optionally render screens with the 188 stub harness. Use made-up examples only.
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [x] `docs/design/ui-audit/screens-a.md`: per screen, findings with checklist item, evidence (file:line or prototype), severity P0–P3, suggested fix.
- [x] Lists duplicated UI (component-rule violations) separately.
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Fixing anything; screens of audit B.

## Result
Wrote `docs/design/ui-audit/screens-a.md` (only file added). Audited from code and the approved dashboard/subscriptions designs; nothing rendered (no browser, combobox fix not deployed). Contrast computed from tokens. Found 0 P0, 4 P1, 21 P2, 22 P3 plus 10 duplicated-UI items. P1: `<main aria-live>` (index.html:64), amounts not mono/tabular (ui.js bidi), transaction row aria-label hides amount (transactions.js:115), raw DB error text in dialogs. Left: browser checks at 320/375/1280, Arabic long strings, 200% zoom, screen reader pass.
