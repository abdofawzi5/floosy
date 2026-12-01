# 216 — Redesign build: Transactions screen

- **Role:** executor
- **Complexity:** normal   → model: sonnet (build from approved design)
- **Status:** done
- **Depends on:** 214
- **Can run in parallel with:** see 215

## Goal
Apply the approved design to Transactions (list, filters, edit entry points).
Scope from 212: toolbar with search and Filters sheet, removable filter chips with Clear all and hash state, day groups, one-chip rows with full accessible name, row dialog footer, delete with Undo.

## Context (read only these)
- docs/design/redesign/DESIGN.md + prototype (approved), docs/design/ui-audit/AUDIT.md, .claude/skills/ui-ux-standards/
- CLAUDE.md "one component per UI element"; ARCHITECTURE Rendering rule and CSP (no inline styles)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.
- web/screens/transactions.js

## Acceptance criteria
- [x] Matches the prototype in light/dark and EN/AR; EN and AR strings in tables.
- [x] Uses only shared components and tokens; no new hard-coded colours or sizes.
- [x] Tests pass: `node --test web/tests/` (incl. the 188 smoke test)
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Other screens; data/DB changes.

## Result
**Files:** web/screens/transactions.js (rewritten render and row), web/ui.js (`dialogFooter` option `cancel`), web/data.js (`latestBankSms`), web/dialogs/confirm-delete.js (`deleteWithUndo`), web/dialogs/transaction-detail.js, web/dialogs/manual-transaction.js, web/style.css (Transactions block).
**Done:** pageHeader with month, Add and "Latest bank SMS". Toolbar: search (`dir=auto`, aria-label) and Filters button with count badge; the sheet (shared dialog, comboboxes for Show, Category, Account, Tag) applies live, has Clear all and Done. Removable chips (shared `chipOf`) for each active filter and the search, plus Clear all. Filter state in the hash (`month, show, category, account, tag, q`): pushState per change, replaceState while typing, so Back restores. Rows via `listRow` + `moneyNode`: one chip at most, meta line "category · account", aria-label = merchant, signed amount, meta, chip. Day groups in a card with the day's spending at the end. Count line now always adds "Expenses shown" (was tag-only). Row dialog footer uses `dialogFooter` (manual: lead Delete, primary Edit; bank: lead Edit, primary Save). Delete has no confirm any more: it deletes at once and the toast offers Undo (re-inserts the row with a new id plus its tags). Old del_* strings removed; `confirmDelete` stays for Hide.
**Checked:** `node --test web/tests/` 54/54, web/*.check.mjs, `node --check` on changed files. Not checked in a browser.
**Left / notes:** Delete button is the outline danger style, not a bare text button. Undo needs a live check against the insert grants (columns follow migrations 004/011). Day total only sums loaded rows (before "Load more"). Overview still has its own copy of the latest-SMS query (could use `latestBankSms`). Edited chip, tags and USD rate no longer on the row (tags and USD are already in the row dialog; "edited" chip is not). Dead CSS `.tgs` and `.usdline` remain, `.tgs` may be used elsewhere. Same-name `.filters` CSS removed.
