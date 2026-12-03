# 294 — Web: build "Create subscription for {merchant}" in the transaction dialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 293 (owner-approved design)
- **Can run in parallel with:** none
- **Files:** `web/dialogs/transaction-detail.js`; `web/dialogs/subscription-link.js` only if `open()` needs a small option to prefill a merchant with no detected row; `web/combobox.js` only if the approved design names an option to add.

## Goal
Build the approved design. No DB change: `subscription_links` already holds `merchant_id`, name, amount, cycle; the link dialog already inserts it (`subscription-link.js` L173). Confirm this and do not add a migration.

## Context (read only these)
- `docs/design/txn-create-subscription/DESIGN.md`
- `web/dialogs/transaction-detail.js` L90-103 (`links`, `mine`, `sub`)
- `web/dialogs/subscription-link.js` `open({ row, merchantLogo, linkCount })`: a row with `merchant_id`, `currency`, `amount` and no `orphan` flag gives detected-mode prefill. A merchant with no detected `subscriptions` row still needs name and currency prefilled.
- `web/screens/subscriptions.js` L73 (how `openLink` is called), `web/data.js` (`merchantName`, subscriptions view rows if cached)

## Acceptance criteria
- [ ] Action shown only when: row is not manual, kind is charge/refund/declined, and `mine.length === 0` (merchant has zero links).
- [ ] Label "Create subscription for {merchant}" in EN and AR (T object), using `merchantName`.
- [ ] Activating it opens the existing link dialog prefilled with that merchant. When a detected `subscriptions` row exists, amount, currency and cycle come from it; otherwise name, merchant and currency come from the transaction.
- [ ] After Save the new link exists and the charge is linked (Automatic picks it as the merchant's only link), following the approved design's post-save behaviour. A cancel or failed save leaves the transaction unchanged.
- [ ] Uses the shared `combobox` / existing button styles. No forked component, no hard-coded text outside T, no `innerHTML`, no inline style.
- [ ] No migration, grant or RLS change.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Subscriptions screen, Brandfetch search, Mac sync, schema.

## Result
Built option (b): ghost button under the Subscription field in `web/dialogs/transaction-detail.js` (shown for non-manual charge/refund/declined with a merchant and 0 links). Opens `subscription-link.js` with new options `merchantId`, `currency`, `fromTxn`, `onClose(newId|null)`; detected row read from `subscriptions` by merchant, else merchant-only prefill. Insert now `.select('id').single()` to return the new id. On close the transaction dialog is rebuilt via `open(id, keep)` with in-memory note/category/subscription (new link selected, focus on Subscription + toast; cancel/Esc refocuses the button). Link only selected until the dialog's own Save. `.sub-new` CSS added in `web/style.css`. `i-plus` already in sprite. No migration/RLS/grant change.
Checks: `node --test web/tests/` 294 pass, 0 fail. Not checked in a browser.
Not done: design's title "Link to a subscription" (existing titles kept); unsaved USD rate input is not carried over the round trip. Design file still says Approval PENDING (owner approved in chat).

### Review (reviewer)
No critical. Important: none. Nits: (1) transaction-detail.js:107 `click` handler async with no guard; double click opens the link dialog twice and registers two onClose, so the txn dialog reopens twice. Fix: disable button during the await. (2) Detected-row query error ignored (L110), silently falls to merchant-only prefill. (3) Link dialog title for the detected case stays "Link to an app" (design asked "Link to a subscription"). (4) Reopened dialog is not dirty-flagged (openDialog resets), so backdrop click drops carried note/category without the warning; USD rate input not carried (already noted). Tester finding (cycle starts on "Use the detected cycle"): existing link-dialog semantics (null cycle = follow detected, subscription-link.js:84-88) and matches the design ("Detected" selected) and the src_det text. Not a bug.
Verified: .select('id').single() only changes the insert branch; update branch, error path, and callers without onClose (subscriptions.js, review-missing.js) unaffected. No ingest/RLS/grant/token change. EN/AR keys present. Combobox exposes .value/.trigger. node --test: 313 pass.
- Review nits: button disabled while awaiting; subscriptions query error falls back to merchant-only prefill; fromTxn title 'Link to a subscription' (EN+AR). Tests re-run.
- Cycle option now reads 'Use the detected cycle (Monthly)' (EN+AR) when the detected cycle is known (key c_det_x); value '' unchanged.
