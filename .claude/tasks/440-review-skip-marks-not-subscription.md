# 440 — Review: Skip on "Is X a subscription?" marks the merchant as not a subscription (with confirm)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 433 (merchants.not_subscription, `useSetNotSubscription`)
- **Can run in parallel with:** none

## Goal
In Review, the card "Not linked to an app" (case D) asks one by one "Is {n} a subscription? Which app?". Today its **Skip** just moves to the next item. Owner wants Skip to mean "no, this is a normal transaction": show a confirmation dialog, and on confirm set `merchants.not_subscription = true` for that row's merchant, then move on.

## Context (read only these)
- `web/src/features/review/useMissing.ts` (`skip`, `advance`, `save` case 'D' — note `mid = row.merchant_id ?? row.id`)
- `web/src/features/review/MissingSection.tsx` (renders `AskOneDialog` with `onSkip`)
- `web/src/features/merchants/hooks.ts` (`useSetNotSubscription`, already invalidates `NOT_SUB_KEYS` incl. `review.missing()`)
- `web/src/components/ConfirmDialog.tsx` (shared confirm; reuse, do not fork)
- `web/src/i18n/review.ts` (EN + AR strings)

## Acceptance criteria
- [x] Case D only: pressing Skip opens `ConfirmDialog` (danger=false). Other cases (B, E, F, G) keep the plain Skip (move on, no write).
- [x] Confirm text (EN): title "Not a subscription?", body "{n} will count as a normal transaction, not a subscription. You can change this in Merchants.", confirm "Mark as normal", cancel "Back". Matching Arabic strings added.
- [x] Confirm: calls `useSetNotSubscription` with `{ id: row.merchant_id, value: true }`; on success toast (existing `saved`/`done` pattern) and the walk advances to the next item; on failure toast `t('fail')` and the walk stays.
- [x] Rows with no `merchant_id`: no confirm; Skip just advances (nothing to mark).
- [x] Back/close on the confirm returns to the same question; nothing is written.
- [x] Confirm button disabled while the mutation is pending.
- [x] Unit test(s) cover: D skip confirmed → mutation called + advance; D skip cancelled → no call; non-D skip → no confirm.
- [x] `npm --prefix web run typecheck`, `lint`, `test` pass.

## Out of scope
- No DB/migration change. No change to the Merchants screen or the subscriptions list.
- No Undo toast.

## Result
Files: `web/src/features/review/useMissing.ts` (skip asks first on D with merchant_id; `confirmSkip` calls `useSetNotSubscription`, toast, advance; failure toasts `fail` and keeps the walk), `MissingSection.tsx` (shared `ConfirmDialog`, danger=false, busy while pending), `web/src/i18n/review.ts` (ns_t/ns_b/ns_ok/ns_back EN+AR), `useMissing.test.tsx` (5 new tests: confirm, cancel, failure, D without confirm-on-B, ask-first).
Checked: typecheck, lint, test (1553 pass) green.

**Verifier verdict (PASS):** all 8 criteria proven. Typecheck, lint clean; full `npm --prefix web run test` 132 files / 1553 tests pass; useMissing 26 pass. Criterion 4 (no merchant_id, no confirm) proven by code only (no dedicated test). Status stays done.

Fix after commit da94556: AppDialog allows one front dialog, so the always-mounted ConfirmDialog never opened over the walk dialog. `MissingSection.tsx` now renders the walk dialog only when `!m.skipping` and mounts ConfirmDialog only while `m.skipping !== null`. Added `MissingSection.test.tsx` (confirm visible after Skip on D; Back returns to the question). typecheck, lint, tests green.
