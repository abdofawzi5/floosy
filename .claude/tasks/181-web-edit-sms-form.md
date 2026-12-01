# 181 — Web: edit SMS rows in the shared form (Bank said, reset, hide/unhide)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (component work from an approved design)
- **Status:** done (browser check is an owner step)
- **Depends on:** 176 (approved), 180 (columns live), 185 (shared merchant dialog)
- **Can run in parallel with:** none (182 touches web/ui.js too)

## Goal
SMS rows open the existing `manual-transaction.js` form in a bank mode: amount, date, currency read-only; kind, account, rate, description, category, note editable; "Bank said: X" + reset under each field present in `bank_values`; a read-only merchant line with Rename opening the shared merchant dialog (185); Hide (SMS) and Unhide (hidden row). No second form.

## Context (read only these)
- docs/design/edit-transaction/DESIGN.md + prototype (from 176)
- web/dialogs/manual-transaction.js, web/dialogs/transaction-detail.js, web/ui.js, the shared merchant dialog from 185
- supabase/migrations/020_sms_edits_hidden.sql header (columns, what the guard allows)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] One form: `manual-transaction.js` gains an option for bank rows (locked fields, Bank said hints, hide/unhide). Manual-row behaviour unchanged (delete still there; no Bank said).
- [ ] "Bank said" hint is an option on the shared field in `web/ui.js` (no screen-built copy); texts in EN and AR via the existing translation table.
- [ ] SMS rows: the rate can be changed after it is set (the read-only lock in transaction-detail.js is removed); a pending rate still sets `fx_source = 'manual'`.
- [ ] Reset writes the bank value from `bank_values` back to the column (description: back to its original, usually empty); the hint disappears after save. Note has no Bank said.
- [ ] Description (this row only) and merchant name (all rows) are separate and labelled so in the form, per the design. Rename calls the 185 dialog with the row's merchant id; after save every row of that merchant shows the new name (via `dataChanged`) unless the row has its own description. No rename code inside the form. Rows without a merchant show no Rename.
- [ ] One shared row-label helper (in `web/data.js` next to `merchantName()`, used everywhere a row is named): the row's `description` if set, else the merchant's `display_name`, else the bank descriptor. Used by the form header; 182 uses it in lists. Small test in `web/tests/`.
- [ ] Only changed columns are sent in the update; amount, date, currency, merchant_id, `bank_values` are never sent.
- [ ] Hide asks for confirmation (shared confirm/dialog), sets `hidden = true`, closes and refreshes via `dataChanged`; Unhide sets it false.
- [ ] Tags keep their save-at-once toggles. Detail-only parts (worth-it, inherited tags) still show for SMS rows.
- [ ] Any new non-trivial helper (e.g. building the update record from changed fields) has a small test in `web/tests/`; `node --test web/tests/` passes.
- [ ] Checked in a browser at 375/1280, RTL, light/dark on made-up data (or listed as an owner step if no browser).
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- List chips and the Hidden list (182). Statement rows. MCP server.

## Result
Changed: web/dialogs/manual-transaction.js (bank mode: locked block, Bank said + reset, merchant line + Rename via 185 dialog, Hide/Unhide, bankRecord update), web/dialogs/edit-calc.js (new, `bankRecord`), web/ui.js (`field` option `bankSaid`, `chip.edited()`, EN/AR strings), web/data.js (`rowLabel`), web/dialogs/confirm-delete.js (options `act`, `yesClass` so Hide reuses it), web/dialogs/transaction-detail.js (Edit button for SMS rows too, header uses `rowLabel`, Edited chip), web/style.css (`.row .grow`), web/tests/edit-calc.test.mjs (new).
Checked: `node --test web/tests/` 35 pass, 0 fail; `node web/data.check.mjs` ok; syntax loads. No browser here: NOT checked at 375/1280, RTL, light/dark, real saves against the live DB.
Notes: SMS rows still open the detail dialog first (it keeps save-at-once tags, inherited tags, worth-it); its Edit button opens the form in bank mode. 182 should open the form directly for hidden rows via `manual-transaction.open({ id })`. Tags inside the form save on Save (manual-form behaviour). Rename returns to a re-opened form, so unsaved typed values are lost (design said kept). In the form the rate lock is gone (editable after set); the detail's read-only rate table is unchanged. No hint when the original description and merchant name are both empty. Declined added as a kind option for SMS rows (allowed by 020).
