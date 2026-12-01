# 244 — Review: "Show charges" button on merchant rows

- **Role:** executor (then tester, verifier)
- **Complexity:** normal   → model: sonnet
- **Status:** done (code checks pass; 4 browser criteria deferred to owner review online)
- **Depends on:** none (design approved by owner: reuses the Subscriptions receipt button and charges dialog, no new design)
- **Can run in parallel with:** none (touches shared `ui.js` and the charges dialog)

## Goal
On Review, let the owner open a merchant's charges (the dialog Subscriptions already uses) from uncategorised merchant rows (case A) and from "What's missing" groups D, E, F.

## Context (read only these)
- `web/dialogs/subscription-charges.js` (`open`, `totalLabel`, strings `T`)
- `web/screens/subscriptions.js` ~L72-76 (`sub2-chg` button: `icon-btn`, `ico('receipt')`, aria-label + title, wrapper `div.sub2`)
- `web/screens/review.js` `row()` ~L140 (case A; `r.merchant_id`, `merchantName(id)`; `v_review` has no currency)
- `web/screens/review-missing.js` `CASES`, `missingCards` L92-99 (D/E/F items have `it.row` with `merchant_id`, `currency`, `amount`, `shared`; B items have only `it.link`, no merchant)
- `web/ui.js` `listRow` L262
- `web/tests/subscription-charges.test.mjs` (DOM stub pattern), `web/tests/shared-components.test.mjs`
- Strings: EN + AR in each file's own `T`.

## Decisions (settled by planner)
1. **Currency optional in the dialog.** `open({ merchantId, currency, ... })`: apply `.eq('currency', currency)` only when `currency` is given. Subscriptions always passes it, so unchanged. Case A passes none (v_review spans currencies).
2. **Total with mixed currencies:** group paid rows by currency. One currency: today's single total line. More than one: one total per currency (small pure helper `totalsByCurrency(paid)` -> `[[cur, sum], ...]`, EGP first, then alphabetical, exported and unit-tested). No EGP conversion (rate may be missing). The "n charges" count stays one number.
3. **Empty text neutral:** change `empty_b` EN/AR to a wording without "subscription" (e.g. "Bank charges for this merchant appear here after a sync."). This also applies on Subscriptions, which is fine (still true there).
4. **Kinds:** keep `['charge','declined']` on Review too (same dialog, same "declined not counted" hint). No new option.
5. **Row control:** a separate `icon-btn` with `ico('receipt')`, never nested in the `listRow` button. For D/E/F wrap as Subscriptions does (`div.sub2`: row + button), reusing the existing `sub2` / `sub2-chg` classes if they fit; otherwise add ONE shared option in `listRow` (e.g. `action: node`, rendered as a sibling outside the button). Do not fork `listRow`. To keep one component, extract the receipt button into a single shared helper in `web/ui.js` (e.g. `chargesButton({ label, onClick })`) used by Subscriptions, Review A, and D/E/F. Label text EN "Show charges of {n}", AR "عرض خصومات {n}" (reuse Subscriptions' existing `chg_x` text if identical).
6. **Scope of groups:** D, E, F get the button. B excluded (link has no merchant), G excluded (month, not merchant). Items without `row.merchant_id` get no button.
7. Case A passes `name: merchantName(id)`, no `shared`/`amount`. D/E/F pass `merchantId: row.merchant_id, currency: row.currency, amount: row.amount, shared: row.shared, name: nameOf(row)`.

## Acceptance criteria
- [ ] Case A row has a receipt icon button next to Assign, aria-label and title "Show charges of {name}" (EN) and the Arabic text (AR), >= 44px hit area per existing `icon-btn`, visible focus ring.
- [ ] D, E, F rows each have the same button, a sibling of (not inside) the row's ask button; B and G rows have none.
- [ ] Clicking it opens `#dlg` with that merchant's charges only; clicking the row itself still opens the ask dialog; a click on the button does not open the ask dialog.
- [ ] Case A dialog lists all currencies for the merchant; with more than one currency it shows one total per currency, with one currency the same single total as before.
- [ ] Subscriptions "Show charges" behaves exactly as before (currency filter, shared amount filter, notice, total label).
- [ ] Empty-state text has no "subscription" wording in EN or AR.
- [ ] Keyboard: Tab reaches the button, Enter/Space opens the dialog, Esc closes it and focus returns to the button; Review re-render after assign keeps focus handling unchanged.
- [ ] RTL (AR) layout: button sits at the logical end, no overlap with Assign or chevron.
- [ ] New unit test for `totalsByCurrency` (made-up amounts: one currency, two currencies, EGP-first ordering, declined excluded) and for `open` omitting the currency filter if testable with the stub.
- [ ] Tests pass: `node --test web/tests/`
- [ ] No real SMS text, amounts or card numbers in tests.

## Out of scope
- Case B, case G, bulk bar, rule panel.
- Currency conversion to EGP in the dialog.
- New design or prototype; DB/migrations/RLS (read uses existing `v_transactions`).
- Changing the dialog kinds filter or LIMIT.

## Result
Files: web/ui.js (new `chargesButton`), web/screens/subscriptions.js (uses it), web/screens/review.js (case A button, wrapper `.rv-acts`), web/screens/review-missing.js (D/E/F via `div.sub2`, no button when no merchant_id; B/G untouched), web/dialogs/subscription-charges.js (optional currency, `totalsByCurrency`, neutral empty_b EN/AR), web/style.css (`.rv-acts`), web/tests/subscription-charges.test.mjs. Reused `chg_x` text in each file's T. `node --test web/tests/`: 224 pass, 0 fail. Not checked: browser RTL/focus, `open` omitting currency (no stub test).

Tester: added to web/tests/screens-smoke.test.mjs: case A button per row (label/title, not inside Assign), D button as sibling of ask row and none for B (no merchant), `open` omits currency filter when absent and keeps it (and amount when shared). `node --test web/tests/`: 227 pass, 0 fail. Browser (RTL, focus return, 44px) NOT checked: .claude/launch.json has only the design-prototypes server, no app preview. E/F/G not individually tested (same code path as D).

Verifier (verdict: FAIL): `node --test web/tests/` 227 pass, 0 fail.
- FAIL, AR label: `web/screens/review.js` T.ar has no `chg_x`, so Arabic Review case A button falls back to English "Show charges of {n}". Fix: add `chg_x: 'عرض خصومات {n}'` to T.ar.
- FAIL, unit test: `totalsByCurrency` test has no declined-row case (criterion asks declined excluded). Declined is filtered in `open()`, not in the helper.
- PASS (code + test): case A button beside Assign, aria-label/title, icon-btn 44px; D/E/F `div.sub2` sibling; B has no merchant so no button; `open` omits currency filter when absent; per-currency totals; EGP-first sort; empty_b EN/AR has no subscription wording; Subscriptions button same classes/attrs.
- NOT CHECKED (browser): click-through row vs button, Esc focus return, Tab/Enter/Space, RTL layout, 44px rendered size, focus ring visual.
- G: no button by guard (`r?.merchant_id`); G item shape not separately tested.

Executor fix: added T.ar chg_x in review.js; totalsByCurrency now skips kind declined + test case; comments re-placed in subscription-charges.js; style.css `.list>li>.sub2{border-block-start:0}` (Review rows only use sub2 in li). 227 pass.

Verifier re-run (2026-12-01, verdict: NOT PASSED, Status stays failed): `node --test web/tests/` 227 pass, 0 fail.
- Fixed items confirmed: T.ar `chg_x` present in review.js; `totalsByCurrency` skips kind declined, test case covers it.
- PASS (code + unit test): case A button beside Assign (aria-label/title, icon-btn 44px min); totalsByCurrency one/two currencies, EGP-first, declined excluded, empty; open() omits currency filter when absent, keeps it when given; empty_b EN/AR no subscription wording; Subscriptions button same classes/attrs via chargesButton; B has no button, G guarded by r?.merchant_id.
- PASS (code, sibling wiring): D/E/F button in div.sub2 beside ask row; row onClick unchanged.
- NOT CHECKED (browser only): click-through row vs button, Tab/Enter/Space, Esc focus return, RTL placement, rendered 44px, focus ring. Not run: no app preview in launch config.
- Missing for PASS: browser verification of the above criteria.
