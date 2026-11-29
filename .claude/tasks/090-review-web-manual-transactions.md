# 090 — Review: manual-transaction dialog and entry points

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (writes to bank data; never below sonnet)
- **Status:** done (reviewed; 0 critical, 2 major, 5 minor; send majors back to executor)
- **Depends on:** 087, 088
- **Can run in parallel with:** 096

## Goal
Read-only review of the web side of Feature A against the 082 design and 011 rules.

## Context (read only these)
- web/dialogs/manual-transaction.js, web/screens/transactions.js, web/screens/overview.js, web/app.js, web/ui.js (diffs from 087–088; ui.js only if the tag toggle moved there)
- docs/design/manual-transactions/DESIGN.md, .claude/tasks/087–088

## Acceptance criteria
- [ ] Payloads match 011 (no id or api source; category required on spending kinds, null or a real category on flow kinds; merchant_id null or an existing merchant).
- [ ] Tag writes go through the shared tag-toggle path; a failed tag write after a saved row is reported, not swallowed.
- [ ] Untrusted text (description, merchant names/ids, account labels) only via textContent; no innerHTML or inline style.
- [ ] One component per UI element: no forked picker, chip or dialog.
- [ ] Delete cannot target an SMS row from the UI.
- [ ] Findings critical / major / minor with file:line; verdict.

## Out of scope
- Editing files.

## Result
Verdict: no open critical. Two major, five minor. node --check clean on all touched files. 011 not live; contract checked by reading SQL only.

Acceptance: (1) payloads match 011: insert keys all granted (004 + 011), no id, source 'manual', no bank (trigger sets), category required on spending kinds (UI + DB), flow kinds null or any category, merchant from existing list only. PASS. (2) tag writes: UI uses shared tagToggles; failed tag write after a saved row reopens with banner + "Save tags" (manual-transaction.js:223-226,267). PASS. (3) textContent only, no innerHTML/inline style in the new files. PASS. (4) one component: tagToggles, confirmDelete, combobox, segmented shared; no fork. PASS. (5) Delete only for source 'manual': fetchRow rejects non-manual (:91), detail shows Delete only if manual (transaction-detail.js:54,148), DB policy owner_delete_manual backs it. PASS.

MAJOR
1. web/format.js:9-13 + web/dialogs/transaction-detail.js:76,77,143,160 (and :158 toast). money() maps every non-USD code to EGP, so a hand-added EUR row shows "EGP 12.00" in the detail dialog and the delete confirm. 011 now allows any 3-letter currency, so this is wrong-money display. Judgement (a): agree with the one-component rule. Fix: extend money() so any 3-letter code prints as itself (EN `EUR 12.00`, AR `12.00 EUR`; EGP/USD unchanged), then delete amountText in manual-transaction.js:63 and use money(). Also fix transaction-detail.js:158 deleted toast, which hard-codes 'EGP' (use row.currency).
2. web/dialogs/manual-transaction.js:265-267. save.disabled = false is set before await doTags(). While tags write, Save is live; a second click inserts a duplicate transaction. Fix: keep Save disabled until the tag write ends; re-enable only on the failure paths (the retry reopen already rebuilds the form).

MINOR
3. manual-transaction.js:98-103 syncTags: delete has no .select(), so a delete that RLS drops (0 rows) reads as success; detail dialog checks data.length. Add .select('tag_id') and check length. Judgement (b): tags on Save as a diff is fine and fits a form (design line 65 says written after the insert); the second write path next to detail's per-click toggle is acceptable, since only the markup is the shared component.
4. manual-transaction.js:236 'Other' accepts USD, then the form treats it as non-auto-rated while the DB auto-rates USD. Reject USD there ("pick USD above") or map it.
5. web/screens/transactions.js:103 usdLine only for USD: a hand-added EUR row shows only its EGP value or a "waiting for rate" chip, never the original EUR amount. Show the original amount for any foreign currency.
6. Judgement (c): web/screens/transactions.js:77,179 only has the empty-state Add button; design (DESIGN.md:18) lists a toolbar Add (secondary, beside search/filters, beside title on mobile). Not critical: the sidebar button and FAB reach the dialog on every screen. It is a small add of the same openAdd; do it before verify, or record it as a waived deviation.
7. manual-transaction.js:262,:15 raw server error text (error.message) is shown in the banner; fine for a single owner, but a constraint name is unfriendly. Prefer tr('fail').

Needs human click-through (no browser): add each kind, cash/account pairing notes, EUR with and without rate, edit date/amount/kind, delete from detail, tag failure banner path, 375px combobox sheet, AR/RTL.
