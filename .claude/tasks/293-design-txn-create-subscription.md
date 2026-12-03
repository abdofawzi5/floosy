# 293 — Design: "Create subscription for {merchant}" in the transaction dialog

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** done (owner approved 2026-12-03)
- **Depends on:** none
- **Can run in parallel with:** none
- **Files:** `docs/design/txn-create-subscription/` (DESIGN.md + clickable prototype)

## Goal
Design how the transaction detail dialog offers "Create subscription for {merchant}" when the merchant has no subscription link. The owner approves before 294.

## Context (read only these)
- `web/dialogs/transaction-detail.js` L90-103 (Subscription combobox: '' Automatic, '-' Not a subscription, then every link)
- `web/combobox.js`, `web/ui.js` (existing button/hint styles); `docs/design/find-app/` for format
- `web/dialogs/subscription-link.js` `open()` (the dialog this action opens; shares `#dlg`)

## Acceptance criteria
- [ ] DESIGN.md compares at least: (a) an extra action option at the end of the dropdown, (b) a secondary button/link under it. It recommends one, reusing the shared `combobox` / existing button styles. If (a), it names the option the shared combobox needs (for example an `action` option kind). No forked control.
- [ ] Label "Create subscription for {merchant}" in EN and AR, RTL checked, long merchant names wrap or truncate.
- [ ] States shown: visible (merchant has 0 links); hidden (>=1 link, manual row, kind not charge/refund/declined); what the user sees after Save (the dialog is the shared `#dlg`, so say whether the transaction dialog reopens with the new link selected or closes with a toast).
- [ ] Prototype is clickable and covers: with detected subscription (prefilled amount and cycle) and without one (name only).
- [ ] Keyboard and screen-reader behaviour written down.
- [ ] Owner approval recorded in the task Result.

## Out of scope
- Any production code. Subscriptions screen changes.

## Result
DESIGN.md + prototype.html written in `docs/design/txn-create-subscription/`. Chosen: ghost button under the dropdown (action, not a value; no combobox change). Owner answers 1-3 applied. Approval: PENDING (date and what was approved to be recorded here).

- Owner approved 2026-12-03 with: option (b) ghost button; keep unsaved note/category edits across the round trip (rebuild from in-memory values); new link is only a selection until the transaction dialog Save.
