# 185 — Web: one shared merchant dialog (rename + app domain)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (component refactor)
- **Status:** done
- **Depends on:** 176 (approved)
- **Can run in parallel with:** 177, 178, 179, 180 (touches only web/, no migration files)

## Goal
Move `editDialog()` from `web/screens/subscriptions.js` into one shared dialog in `web/dialogs/` (merchant name + app domain), add what 176's design asks for (note that the name applies to all rows; "Bank name: <descriptor>" with reset), and make subscriptions call it. 181 then calls the same dialog from the transaction form.

## Context (read only these)
- docs/design/edit-transaction/DESIGN.md (from 176)
- web/screens/subscriptions.js (`editDialog()`), web/data.js (`merchantName()`), web/ui.js (`dialogShell`, `field`, `errorBanner`)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] New `web/dialogs/merchant-edit.js` (or the name the design gives) exports one `open(merchantId, opts)`; no screen-specific text or data fetching beyond the merchant row; labels via the translation table (EN and AR).
- [ ] `subscriptions.js` no longer builds its own dialog; it calls the shared one. Its behaviour (name and domain validation, save, toast, `dataChanged`) is unchanged.
- [ ] Rename writes only `merchants.display_name` (and `app_domain` when shown) for that one `id`; never `id` or `category_id`. Reset to the bank name sets `display_name` to null (`merchantName()` then falls back to the bank descriptor).
- [ ] Same validation as today (trimmed, at most 80 chars, no control chars), matching the 010 check.
- [ ] `node --test web/tests/` passes; any new non-trivial helper has a small test.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- The transaction form (181), lists (182), migrations, MCP server.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Files: new `web/dialogs/merchant-edit.js` (`open(merchantId, { domain, appDomain, count, title, toast, back })`: Name + Bank name + Reset to bank name, optional App domain; writes only `display_name` (+ `app_domain` when `domain`) for that id; empty name stores null; EN/AR table). `web/screens/subscriptions.js`: `editDialog` and its now-unused strings/imports removed, pencil calls the shared dialog with `domain: true` and its own title/toast. 181 passes `back` (return to form) and `count`.
Checked: `node --check` on both files, `node --test web/tests/` 32 pass. Not browser-tested. Change: subscriptions name error now uses the design text (up to 80 chars or empty). Merchant id is the bank descriptor, so "Bank name" shows the id.
