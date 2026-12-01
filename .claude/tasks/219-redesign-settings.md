# 219 — Redesign build: Settings screens

- **Role:** executor
- **Complexity:** normal   → model: sonnet (build from approved design)
- **Status:** done
- **Depends on:** 214
- **Can run in parallel with:** see 215

## Goal
Apply the approved design to all Settings tabs.
Scope from 212: tabs with arrow keys, View rows (language, theme, currency), category rows with switch text and inline icon picker, neutral Custom swatch, rates table, tags, features.

## Context (read only these)
- docs/design/redesign/DESIGN.md + prototype (approved), docs/design/ui-audit/AUDIT.md, .claude/skills/ui-ux-standards/
- CLAUDE.md "one component per UI element"; ARCHITECTURE Rendering rule and CSP (no inline styles)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.
- web/screens/settings*.js

## Acceptance criteria
- [ ] Matches the prototype in light/dark and EN/AR; EN and AR strings in tables.
- [ ] Uses only shared components and tokens; no new hard-coded colours or sizes.
- [ ] Tests pass: `node --test web/tests/` (incl. the 188 smoke test)
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Other screens; data/DB changes.

## Result
Tabs (arrow/Home/End, RTL aware), switch On/Off text, neutral Custom swatch, tags and features rows were already in place from 213/214. Changed:
- web/dialogs/icon-picker.js: `openIconPicker` pop-up replaced by inline `iconPicker({current,onPick})` (A:D-2); Enter in its search no longer submits the form.
- web/screens/settings-categories.js: icon picker opens inline under the icon row via `disclosure`; dialog footer uses `dialogFooter`.
- web/screens/settings-view.js: default currency is the shared `combobox` (was segmented); failed save redraws the tab.
- web/screens/settings-rates.js: rates use shared `dataTable` (end-aligned mono rate, sr-only action head).
- web/ui.js: `dataTable` heads may be nodes; comment fix. web/style.css: `.ip` now inline box, `.ip-wrap`, mono rate cell.
Checked: `node --test web/tests/` 76 pass, `node --check` on edited files. Not checked in a browser (light/dark, EN/AR visual). Left: tags/features rows use `.srow`/`.setrow`, not `listRow`.
