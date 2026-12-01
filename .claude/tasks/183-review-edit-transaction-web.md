# 183 — Review: edit any transaction (web)

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (review of a normal diff)
- **Status:** done (no critical, no major; 6 minor)
- **Depends on:** 182 (and 185)
- **Can run in parallel with:** none

## Goal
Read-only review of the 185, 181 and 182 diffs.

## Context (read only these)
- `git diff` of web/ for 185, 181 and 182; docs/design/edit-transaction/DESIGN.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Findings listed as critical / major / minor with file:line.
- [ ] Checked: one shared form, one shared merchant dialog (subscriptions and the edit form both call it) and one shared chip; no forked form, field, dialog or chip; no hard-coded text in components.
- [ ] Checked: updates never send amount, date, currency or `bank_values`; errors shown with the shared error banner; data refreshed via `dataChanged`.
- [ ] Checked: manual-row edit and delete behave as before.
- [ ] Checked: matches the approved design (fields, Bank said, reset, per-row description vs merchant rename, one row-label helper, hide/unhide, Edited chip shown only for kind/account/rate/description).
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing any file other than this task file.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Review (reviewer, 2026-12-01). Verdict: Approved, no critical, no major. node --test web/tests (35), mac-sync (42), mcp-server tests all pass.
Checked OK: one form (manual-transaction.js bank mode), one merchant dialog (merchant-edit.js used by subscriptions and the form), one chip (chip.edited/hidden in ui.js), one field() with bankSaid; bankRecord never sends amount/date/currency/merchant/bank_values (tested; amount/currency not in bank rec); all user text via textContent; errors via errorBanner; dataChanged after writes; manual edit/delete path unchanged; MCP match_statement_rows now reads transactions (hidden SMS rows still match), test asserts it.
Minor:
1. manual-transaction.js:17 merch_h (EN+AR) says the merchant name is the title; rowLabel now puts description first (design-approved), so for manual rows with both it is wrong. Fix text.
2. manual-transaction.js:197 Bank said for description hidden when original description and merchant are both empty; Reset gone, user must clear by hand. Acceptable (rare); optional: show "(none)".
3. ui.js field(): Reset hides its hint for good; after reset then re-edit no second reset until reopen. Acceptable.
4. Rename (manual-transaction.js:238) reopens form, loses unsaved typed values. Acceptable; fix only if users complain (or confirm/skip reopen).
5. transactions.js:62-68 Hidden list ignores month, search, filters; month picker does nothing there. Acceptable; consider hiding picker/filters when show=hidden.
6. manual-transaction.js:244 unhide failure uses tr('fail') not fail_hide-style text; eye-off path hand-drawn (valid SVG, check visually). Subscriptions transaction panel (subscriptions.js:59) shows no Edited chip.

Fixed review-183 minors 1,2,5,6 (merch_h text, fail_unhide, subscriptions Edited chip, Hidden view hides month/search/filters) and the reset hint (re-shows after re-edit). Executor.
