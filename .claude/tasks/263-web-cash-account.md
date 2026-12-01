# 263 — Web: Cash is a real account (manual dialog, row label, accountName)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 261 (026 live; the dialog then sends `account_id='cash'`, which fails before 026)
- **Can run in parallel with:** 262, 264 (different files)

## Goal
The web stops treating "no account" as cash. The real `cash` row from `load().accounts` replaces the dialog's synthetic Cash option, and one shared `accountName()` gives every account its display name.

## Context (read only these)
- `web/data.js` (`load`, `merchantName` as the pattern), `web/i18n.js`
- `web/dialogs/manual-transaction.js` lines 110-150 and ~274 (Cash pairing, synthetic option, `acct.value === 'cash' ? null`)
- `web/tx-row.js` lines 36-45 (`where`)
- `web/tests/screens-smoke.test.mjs` (fixtures with manual cash rows)

## Acceptance criteria
- [ ] `web/data.js` exports `accountName(idOrRow)`: the label if set; for `cash` with no label "Cash"/"نقدي" by `lang()`; else the id; unknown id → the id. No other screen builds its own account label.
- [ ] `manual-transaction.js`:
  - no synthetic `'cash'` option; options come from `accounts` with `accountName` labels;
  - manual mode: Cash ↔ `cash_expense` pairing works as today using the real `cash` id; the save sends `account_id: 'cash'` (never null) for cash;
  - bank (SMS) mode: the `cash` account is not offered;
  - editing an old row still opens with Cash selected.
- [ ] `tx-row.js` shows `accountName(x.account_id)`; a cash row reads as the cash account name (the old "Paid in cash" fallback is removed if unused).
- [ ] Test fixtures use `account_id: 'cash'` for manual cash rows; a test checks the dialog never offers Cash twice and saves `'cash'`.
- [ ] Tests pass: `node --test web/tests/`. `graphify update .` run.

## Out of scope
- Transactions filter labels (266), the Accounts tab (265), any SQL.

## Result
Files: web/data.js (accountName), web/dialogs/manual-transaction.js, web/tx-row.js, web/tests/screens-smoke.test.mjs.
- accountName(idOrRow) in data.js; dialog options come from `accounts` (cash hidden in bank mode), no synthetic option, saves `account_id: acct.value` ('cash' not null); tx-row uses accountName, `cash_paid` text removed; unused dialog `cash` i18n keys removed.
- Test: fixtures use account 'cash'; new dialog test (Cash offered once, save sends 'cash'); fake DOM got `prepend`. `node --test web/tests/` 251 pass. graphify update run.
- Note: txRow still takes an `accounts` option that is now unused (callers untouched; cleanup later).
