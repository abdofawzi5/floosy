# 295 — Test: "Create subscription for {merchant}" visibility and prefill

- **Role:** tester
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 294
- **Can run in parallel with:** none
- **Files:** `web/tests/` (a new `txn-create-subscription.test.mjs`, or extend `sub-links-calc.test.mjs`)

## Goal
Cover the show/hide rule and the prefill, with made-up data only.

## Context (read only these)
- `web/dialogs/transaction-detail.js` (the pure helper from 294, if one was extracted), `web/tests/sub-links-calc.test.mjs`, `web/tests/combobox-render.test.mjs`

## Acceptance criteria
- [ ] Shown for charge/refund/declined with 0 links. Hidden with 1 or more links, for a manual row, and for each other kind.
- [ ] Prefill: with a detected row uses its amount, currency and cycle; with none uses merchant name and currency only.
- [ ] EN and AR label both contain the merchant name.
- [ ] No real SMS text, amounts or card numbers.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Production code changes (report a bug back to the executor).

## Result
- Added `web/tests/txn-create-subscription.test.mjs` (19 tests, DOM and `db.from` stubs as in `brand-search.test.mjs`; made-up merchants `Demo Shop` / `Other Cafe`, amounts 12.5 / 9 / 40). Production code not touched.
- Covered: button shown for charge, refund, declined with zero links; hidden with 1 or 2 links; still shown when links belong to another merchant; hidden for manual row, for atm / xfer_out / xfer_in / salary / card_payment, and when the row has no merchant.
- Covered: EN label `Create subscription for Demo Shop`; AR label has the `إنشاء اشتراك لـ` prefix and the merchant name.
- Covered: prefill from a detected subscriptions row (price 12.5, USD shown as fixed text, name from merchant, cycle on "Use the detected cycle", source notice); prefill with no detected row (name from merchant, price empty, currency from transaction, no cycle option, merchant-only notice); EGP default; name prefill in AR.
- Run: `node --test web/tests/` → 313 tests, 313 pass, 0 fail, 0 skipped, 0 todo (294 before + 19 new). Superseded by the update below.
- Update (owner decision): the detected option now reads "Use the detected cycle (Monthly)". The prefill test asserts that label, and a new fallback test asserts the plain label when the row has no cycle. Suite now 314 tests, 314 pass, 0 fail (`node --test web/tests/`).
- Not covered: post-save rebuild and cancel path (294 criteria, not in 295 scope); no browser run.
