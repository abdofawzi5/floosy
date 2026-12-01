# 176 — Design: edit any transaction (SMS edit, Bank said, hide, Edited chip)

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design + user decision)
- **Status:** done (approved 2026-11-30)
- **Depends on:** none
- **Can run in parallel with:** none (177 and 185 wait for the decisions recorded here)

## Goal
Design how an SMS row is edited in the existing shared form, how "Bank said: X" and reset look, how a row is hidden and unhidden, and the "Edited" chip. Get the user's approval before any build task starts.

## Decided with the user (final, do not reopen)
- SMS rows: editable with bank originals = kind, account, rate (also after it is set), description (every row, with or without a merchant). Also editable: category, note, tags, hidden. Locked = amount, date, currency.
- Two name edits, both kept: (a) per-row `description` (this row only, Bank said + reset); (b) merchant rename = the merchant's `display_name` for all its rows, through the shared merchant dialog (185). Category rules keep working (same merchant, new name). List label rule (one shared helper, used everywhere a row is named): the row's `description` if set, else the merchant's `display_name`, else the bank descriptor.
- "Edited" chip shows only when a kind, account, rate or description change is stored. Category, tags, note and merchant rename never trigger it.
- Bank values are kept. Under each changed field: "Bank said: X" plus a reset to the bank value.
- SMS rows are hidden, never deleted. Hidden rows are in no total or view. A `--full` resync never brings them back or un-hides them. There is a way to unhide.
- Edited SMS rows show a small "Edited" chip in lists, same style as the "Manual" chip (`chip.manual()` in `web/ui.js`).

## Context (read only these)
- web/dialogs/manual-transaction.js (the one edit form; reuse it, do not draw a second form)
- web/dialogs/transaction-detail.js (today's SMS dialog)
- web/ui.js (`dialogShell`, field, `errorBanner`, `chip`)
- web/screens/transactions.js (list rows, filters)
- web/screens/subscriptions.js `editDialog()` (today's merchant name + app domain dialog; it becomes the one shared merchant dialog in 185)
- docs/design/manual-transactions/DESIGN.md, docs/design/dashboard/DESIGN.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `docs/design/edit-transaction/DESIGN.md` + clickable prototype (375/1280, RTL Arabic, light/dark).
- [ ] The SMS edit uses the same form as manual rows: amount, date and currency are shown read-only; every other field is the manual form's field. No second form is designed.
- [ ] "Bank said: X" + reset shown for kind, account, rate and description. For rate, "Bank said" means the first rate the row had (API or earlier manual); a pending rate that gets its first value is NOT an edit. For description, "Bank said" shows the original description, or the merchant name the row showed before when the original is empty.
- [ ] Description vs merchant name in the form: the description field (this row) sits above a read-only merchant line with a Rename action that opens the ONE shared merchant dialog (the subscriptions `editDialog()`, moved to `web/dialogs/` in 185). The dialog says the new name applies to every row of this merchant and shows "Bank name: <descriptor>" with a reset. The design shows the case where both exist (list shows the description) and a row with no merchant (no Rename). No second rename UI.
- [ ] Hide: where the button is, the confirm text, and where hidden rows are listed and unhidden (default proposal: a "Hidden" filter on the Transactions screen; opening a hidden row shows "Unhide").
- [ ] "Edited" as decided above (kind, account, rate, description only). Decided by the user 2026-11-30: merchant rename and note never count.
- [ ] Every new text in EN and AR. Only made-up data in the prototype.
- [x] User approval recorded in this file (date + any changes asked).
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code in `web/`, migrations, MCP server.
- Editing amount, date or currency of SMS rows; editing or hiding statement rows.

## Result
Designed: `docs/design/edit-transaction/DESIGN.md` + `prototype.html` (clickable: edit, Bank said/reset, rename dialog, hide/unhide, Hidden + Edited filters, EN/AR, light/dark). Checked headless in Chrome (form renders, no script errors, EN dark and AR light); not checked: real 375/1280 click-through. Open question: add an Edited filter chip beside Hidden (default yes). User approval NOT yet recorded; 177/181/182/185 must wait.

Approval: 2026-11-30, owner in chat. Approved with the "Edited" filter chip on Transactions. 177, 181, 182 and 185 may start.
