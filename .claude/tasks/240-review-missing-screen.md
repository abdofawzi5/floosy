# 240 — Review screen: grouped "what's missing" with one-question dialogs

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** verified in code (243); owner live check pending
- **Depends on:** 238, 239, 234 (approval)
- **Can run in parallel with:** 237

## Goal
The Review screen shows every approved case grouped by what is missing, with counts. Each item opens the shared ask-one dialog (239), which writes the one value. The current category flow (suggestions, Assign, rules, bulk) keeps working.

## Context (read only these)
- `docs/design/subs-review-missing/DESIGN.md` (approved), the prototype
- `web/screens/review.js`, `web/screens/review-missing-calc.js` (238), `web/dialogs/ask-one.js` (239)
- `web/dialogs/subscription-link.js` (opened for case D "Yes")
- `web/app.js` `refreshBadge()` (only if DESIGN.md changes the badge scope)

## Acceptance criteria
- [ ] Review loads the data that 238 needs (`v_review`, `subscriptions`, `subscription_links`, merchant domains, and rate-pending only if case G is kept). It renders the groups in the approved order, with counts.
- [ ] Each kept case writes only its one column, through the owner's normal grants. No new RPC, grant or migration.
  - B: `subscription_links.app_domain`;
  - C: `merchants.app_domain`;
  - E: `subscription_links.amount`;
  - F: `subscription_links.cycle`;
  - G: a rates row, as Settings > Rates writes it.
- [ ] After a save: `dataChanged()`, a toast, the item leaves its group, and focus moves to the next item.
- [ ] Case A still works as before: suggestions, Assign, Make a rule, bulk select.
- [ ] The nav badge follows DESIGN.md.
- [ ] Loading, empty ("Nothing is missing") and error with retry states. EN/AR, RTL, dark mode.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Storing "not a subscription" answers (needs a migration; separate task if the owner approves).
- MCP `review_inbox` changes.

## Result
- Files: new `web/screens/review-missing.js` (`loadMissing()`, `missingCards()`, per-case dialog config); `web/screens/review.js` (loads via `loadMissing`, draws cards B D E F G under case A, new empty text); `web/app.js` (nav badge = `badgeCount` of all groups except D); `web/tests/screens-smoke.test.mjs` (empty text, one new test).
- Writes: B `subscription_links.app_domain`, E `.amount`, F `.cycle`, G `fx_rates` insert (source manual, as Settings > Rates). D "Yes" opens the link dialog after closing the ask dialog (walk stops there). No migration, RPC or grant.
- Case A follow-up: inline combobox, bulk and rules unchanged. Added "Ask one by one" button in the A list head (`review.js` `walk()`), ask-one `category` control, same `merchants.category_id` update as inline Assign (no rule). New optional ask-one cfg `suggest { line, use, value }` renders "Suggested: like X" plus a "Use {category}" button. 207 tests pass.
- Known gaps: after a save the page re-renders (dataChanged) and focus is the dialog's next item, not a row after the last one. D link dialog gets no merchant logo preview. Badge runs 5 reads per data change.
- Checked: `node --test web/tests/` 206 pass. Not checked in a browser.

## Verification (243, verifier, 2026-12-01)
- Criterion 1 PASS in code: web/screens/review-missing.js:38-45 reads v_review, subscriptions, subscription_links, v_transactions rate_pending and fx_rates. No merchants read (case C cut in DESIGN). Groups in order (calc) and counts shown on the card chip (review-missing.js:80).
- Criterion 2 PASS: B app_domain (review-missing.js:50-51), E amount (:59), F cycle (:62), G fx_rates insert with the same shape as web/screens/settings-rates.js:92 (currency, month, egp_per_unit, source manual). D Yes opens the link dialog (:55). No new migration (no changes under supabase/), no RPC.
- Criterion 3 PARTIAL, owner live check pending: walk onSave calls dataChanged and toast (review-missing.js:74). The next item moves into the same dialog. Suspected gap: dataChanged triggers route() (web/app.js:126), which re-renders the screen, so the opener row is detached and focus on close falls back to #main (ui.js:62). Confirm live.
- Criterion 4 PASS in code: A keeps inline combobox, Assign, rules, bulk (review.js diff only adds the walk and the "Ask one by one" button; removed lines are the old copy and the list shape). Live behaviour: owner live check pending.
- Criterion 5 PASS: nav badge = badgeCount of all groups except D (web/app.js:114, web/screens/review-missing-calc.js:28).
- Criterion 6 PASS in code: loading (review.js:50), error with retry (review.js:56), empty "Nothing is missing" (review.js:177; test screens-smoke.test.mjs:187-190). EN/AR, RTL, dark: owner live check pending.
- Criterion 7 PASS: `node --test web/tests/` 221 pass.
- Fixes for 243: after a walk saves, `dataChanged()` re-renders Review and detaches the opener. `askFrom(cfg, kind)` (review-missing.js, used by A and B-G) adds a one-shot `close` listener on `#dlg` that polls (100ms, 2s max) for the new `[data-case="X"]` "Ask one by one" button and focuses it. If that group is gone it focuses the first remaining `[data-case]`, else the h1. No `ask-one.js` change. One smoke test added; the DOM stub's `querySelectorAll` now accepts `[attr]` / `[attr="v"]`. 223 tests pass. Not browser-checked.
