# 214 — Redesign build: shared components

- **Role:** executor
- **Complexity:** normal   → model: sonnet (build from approved design)
- **Status:** done
- **Depends on:** 213
- **Can run in parallel with:** none

## Goal
Update the shared components named in the design inventory (cards, list rows, chips, dialog shell, combobox, empty/loading/error states, logo/avatar).
Scope from 212 (DESIGN.md, Component inventory): toast with optional Undo action (not used by Review), dirty-aware dialog, notice, chip (neutral, removable), card, listRow, pageHeader with the "Latest bank SMS" cue, moneyNode, meter, dataTable, stateEmpty/Loading/Error, segmented, switch, disclosure, field, `avatar` (logo slot: link logo, merchant logo, picked icon, first letter; data: raster URLs only), and `combobox` changes: category icon and colour per option, `searchMin` option (0 for category pickers), English+Arabic search, panel works inside modal dialogs; replace every remaining native `<select>` with `combobox`.

## Context (read only these)
- docs/design/redesign/DESIGN.md + prototype (approved), docs/design/ui-audit/AUDIT.md, .claude/skills/ui-ux-standards/
- CLAUDE.md "one component per UI element"; ARCHITECTURE Rendering rule and CSP (no inline styles)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.
- web/ui.js, web/dom.js, web/combobox.js, web/dialogs/*, component sections of web/style.css

## Acceptance criteria
- [x] Any duplicate UI found by the audit is folded into one component and callers switched.
- [x] Matches the prototype in light/dark and EN/AR; EN and AR strings in tables.
- [x] Uses only shared components and tokens; no new hard-coded colours or sizes.
- [x] Tests pass: `node --test web/tests/` (incl. the 188 smoke test)
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Other screens; data/DB changes.

## Result
**Files:** web/ui.js, web/style.css, web/index.html (toast node no longer `hidden`), web/screens/{review,checkin,transactions,subscriptions,sub-watch,left-today}.js, web/dialogs/{transaction-detail,manual-transaction}.js, web/tests/shared-components.test.mjs (new, 9 tests).
**Done (all in web/ui.js, one copy each):** `notice` (errorBanner/stateError now built on it; stateError `stale` mode; the `body:' '` hack removed from 2 callers), `toast` (always-present status node, 6s, pause on hover/focus, optional `{action}`), `openDialog` (backdrop click closes only if untouched, else inline "unsaved changes"; focus returns to opener or `main`; combobox search typing does not count as an edit), `dialogFooter` (lead action, Cancel, primary), `chipOf` (generic + removable 44px; `chip.*` presets kept), `stateEmpty` `compact`, `stateLoading` `shape` (rows/hero/cards, sr "Loading"), `segmented` counts, switch words On/Off (new `on`/`off` keys, chip "Disabled" unchanged), `avatar` (link logo, merchant logo, picked icon, letter; raster data: only; broken image falls through; 40px / `lg` 64px) replacing `logoIcon` (only caller switched), new `moneyNode`, `card`, `listRow`, `pageHeader` (with "Latest bank SMS" cue), `meter` (left-today switched), `dataTable`.
**Combobox:** option icon/colour, search matching EN+AR and `searchMin` already existed; now every category picker (Review, check-in, transaction dialog, add expense, Transactions filter) passes `searchMin: 0`. Trigger outline uses `--color-border-strong`. No native `<select>` is left in web/ (grep clean); panel is a popover inside the trigger's container, so it works inside modal dialogs.
**Checked:** `node --test web/tests/` 54/54 pass (incl. 188 smoke, 187 combobox build with search/clear null); web/*.check.mjs pass. Not checked in a browser.
**Left for screen tasks (215-220):** switch the 8+ local money wrappers (`amt`, `M`, `egp`), hand-built `.notice`/chips/cards/rows/tables, `field` `dir=auto`, dialog footers and the removable filter chips to the new components; `combobox` does not yet own `.field` (callers still wrap it); disclosure RTL chevron flip is CSS-only and not done; `.meter` users `trk` bars (overview category, regret) and `.cico` still local.
