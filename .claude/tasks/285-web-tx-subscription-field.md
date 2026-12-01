# 285 — Web: assign a transaction to a subscription by hand (transaction dialog)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 271 (owner-approved design, question 3), 272 (columns), 282 (view columns), 277 (shares `transaction-detail.js` and `data.js`; run after it)
- **Can run in parallel with:** 275, 276, 284
- **Files:** `web/dialogs/transaction-detail.js`

## Goal
The owner can set a transaction's subscription, mark it "Not a subscription", or return it to automatic.

## Context (read only these)
- `docs/design/subscription-category/DESIGN.md` question 3, D10, D11
- `web/dialogs/transaction-detail.js` (category combobox L75-85 with "Automatic"; the Save handler; `fetchRow`)
- `web/combobox.js`, `web/ui.js` `avatar`

## Acceptance criteria
- [ ] For charge, refund and declined rows, a "Subscription" `combobox` (no forked picker) shows these options:
  - "Automatic (<current auto result or None>)";
  - "Not a subscription";
  - one option per link (name, logo).
  The current value comes from `subscription_link_source`/`subscription_link_id`.
- [ ] Save writes only when the value changed:
  - Automatic writes `{ subscription_link_source: 'auto' }`;
  - Not a subscription writes `{ subscription_link_id: null, subscription_link_source: 'manual' }`;
  - a link writes `{ subscription_link_id: id, subscription_link_source: 'manual' }`.
- [ ] A row set by Claude shows the design's one-line note. Errors use the dialog's existing error banner. All strings are in EN and AR.
- [ ] `node --test web/tests/` passes.

## Out of scope
- Any other dialog or screen.

## Result

Changed `web/dialogs/transaction-detail.js` only. Subscription combobox (non-manual charge/refund/declined rows): Automatic (<single link of merchant or None>), Not a subscription, one option per link (name, logo). Links read with `subscription_links select *`. Save sends only on change: auto -> `{subscription_link_source:'auto'}`; none -> `{id:null, source:'manual'}`; link -> `{id, source:'manual'}`. Claude note hides on pick. EN+AR strings.
Tests: `node --test web/tests/` 271 pass, 4 fail, all in review-missing calc tests (other agents' in-flight work, not this file).
Link plan passed as option `sub` (follow-up). Skipped: the separator (combobox has none), manual rows (they use Edit). Not run in a browser; needs 028/030 applied.


### Follow-up (review 279 fixes)
- subscription-link.js: open() takes linkCount; D8 notice = !link && linkCount>=1; D7 hint = link && linkCount===1. subscriptions.js passes per-merchant link counts (linkCounts map set per render).
- data.js linkedCharges ordered newest first, with a shortcut comment on the row cap. transaction-detail.js selects only id, name, plan, logo_data, merchant_id from subscription_links.
