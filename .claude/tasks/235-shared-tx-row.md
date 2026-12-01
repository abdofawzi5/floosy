# 235 — Shared transaction row component

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** verified in code (243); owner live check pending
- **Depends on:** 234 (owner approval)
- **Can run in parallel with:** 236, 238, 239

## Goal
The subscription charges dialog (237) needs the same transaction row that Transactions uses. Per "one component per UI element", move `row()` (and the helpers only it uses: `amountOf`, `rowChip`, kind icons, kind labels) out of `web/screens/transactions.js` into one shared component. Transactions then calls it. The look does not change.

## Context (read only these)
- `web/screens/transactions.js` `row()`, `amountOf()`, `rowChip()` (around L90–120) and the `T` strings they use
- `web/ui.js` (`listRow`, `chip`, `moneyNode`); `docs/design/subs-review-missing/DESIGN.md` (approved)

## Acceptance criteria
- [ ] One exported function, e.g. `txRow(x, { accounts, onClick })`, in `web/ui.js` or a new `web/tx-row.js` (follow DESIGN.md). It holds no fetching. Its EN/AR strings move with it.
- [ ] `transactions.js` uses it, and no copy of the old row code stays there.
- [ ] Transactions looks and behaves the same: title, meta, chip, signed amount, aria-label, hidden rows open the form and others open the detail.
- [ ] Tests pass: `node --test web/tests/` (the screens smoke test included).

## Out of scope
- The charges dialog (237). Any visual change.

## Result
Files: new web/tx-row.js (exports txRow, EXPENSE; own EN/AR strings); web/screens/transactions.js now calls txRow with onClick (hidden -> form, else detail). Unused imports/strings removed. `node --test web/tests/`: 202 pass. Not checked visually in browser.

## Verification (243, verifier, 2026-12-01)
- Criterion 1 PASS: `txRow` exported at web/tx-row.js:36; EN/AR strings in web/tx-row.js:9-16 (T), no fetch.
- Criterion 2 PASS: web/screens/transactions.js:7 imports txRow; line 124 calls it. No `amountOf`, `rowChip`, `KIND_ICON` or old row code left in transactions.js.
- Criterion 3 PASS in code: label join identical to HEAD `row()`; click: hidden -> openForm, else openDetail (transactions.js:124). Visual/behaviour: owner live check pending.
- Criterion 4 PASS: `node --test web/tests/` 221 pass, 0 fail.
- Owner live check pending: Transactions list looks unchanged (EN, AR, dark).
