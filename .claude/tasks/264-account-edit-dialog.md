# 264 — Build: account edit dialog (name + tags)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 257 (owner approval), 261 (027 live: `account_tags`, `accounts.label` grant)
- **Can run in parallel with:** 262, 263, 266

## Goal
New `web/dialogs/account-edit.js` exactly as approved in `docs/design/accounts/`: rename an account and toggle its tags. Built only from shared components.

## Context (read only these)
- `docs/design/accounts/DESIGN.md` question 4 + prototype
- `web/dialogs/merchant-edit.js` (rename + reset pattern), `web/dialogs/transaction-detail.js` lines 101-125 (`tagToggles`, insert/delete on toggle)
- `web/ui.js` (`dialogShell`, `dialogFooter`, `field`, `tagToggles`, `toast`, `dataChanged`), `web/data.js` (`load`, `accountName` from 263 if merged, else read `label || id`)

## Acceptance criteria
- [ ] `open(account, { onDone })` (or the signature DESIGN.md gives): name field (max 60, trimmed; empty = default name, sends `label: null`); writes `accounts.update({ label })` by `.eq('id', id)`.
- [ ] Tags via the shared `tagToggles`: toggle on = `account_tags.insert({ account_id, tag_id })`, off = `.delete().eq('account_id', id).eq('tag_id', t)`; disabled tags hidden unless already on; the save model (on toggle or on Save) follows DESIGN.md.
- [ ] The copy says the tags apply to every past and future transaction of the account (EN/AR).
- [ ] On failure: error banner, dialog stays open, nothing shown as saved. On success: `dataChanged()` once (or what 265 needs to avoid a full re-render; follow DESIGN.md).
- [ ] Any missing ability is added as an option on the shared component, never a copy. aria-labels, 44px targets, RTL.
- [ ] Tests pass: `node --test web/tests/`.

## Out of scope
- The Accounts screen (265). Any SQL.

## Result
- Added `web/dialogs/account-edit.js`: `open(account, { tags, tagIds, count, onDone })`. One Save (DESIGN owner decision 2): writes `accounts.label` (empty or default name -> null, only if changed), then `account_tags` insert/delete diff. Name max 60 trimmed, reset button, tags via shared `tagToggles` (disabled hidden unless on), read-only facts, EN/AR strings, error banner keeps dialog open, success: close, toast, `dataChanged()` once, then `onDone()`.
- No change to `web/ui.js` (no new option). Screen 265 passes `tags`, `tagIds`, `count`.
- Checked: `node --check` ok; `node --test web/tests/` 2 failures, both in transactions (task 266 in progress in web/screens/transactions.js), none from this file. Dialog has no unit test (needs DOM; left to 268).
