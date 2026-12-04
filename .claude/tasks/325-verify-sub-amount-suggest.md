# 325 — Verify: amount-match subscription suggestions

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** done (pass after re-check; see the end of Result)
- **Depends on:** 324 (no open critical findings)
- **Can run in parallel with:** none

## Goal
Pass/fail each acceptance criterion of 320-323.

## Context (read only these)
- .claude/tasks/320 to 324 task files

## Acceptance criteria
- [ ] Every criterion of 320, 321, 322 and 323 checked and marked pass/fail with evidence in Result.
- [ ] Owner approval date present in docs/design/sub-amount-suggest/DESIGN.md.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Editing code.

## Result
**Verdict: FAIL.** Checked 2026-12-04 on the uncommitted tree. Criteria not met: 322.2 (card not browser-checked against prototype), 322.7 (refunds and declined linked by Confirm do not show on Subscriptions), 320.9 (320 Status/Result stale).

Gates: `node --test web/tests/` = 399 pass, 0 fail. `python3 -I -m unittest discover mac-sync/tests` = Ran 41, OK. `graphify-out/graph.json` (18:21) is newer than the changed sources (18:20).

**321 calc** (`web/screens/sub-amount-suggest-calc.js`, tests in `web/tests/sub-amount-suggest-calc.test.mjs`)
- File, no DOM/fetch, export, return shape, sort by name then id: PASS.
- Rules (2+ links, kinds, source auto, link null, exactly one equal link, numeric compare): PASS (tests 11-40).
- Null link amount or currency never matches: PASS (test "null link amount or currency").
- Single-link merchant gives nothing: PASS (test).
- Suite passes: PASS.

**322 Review card** (`web/screens/sub-amount-suggest.js`, `review-missing.js`, `review-missing-calc.js`, `ask-one.js`, `subscription-link.js`)
- loadMissing reads candidates, no request when no 2+ merchant, read errors throw: PASS (test "no card H and no transactions request", test "candidate read pages").
- Card renders as design, shared components, EN+AR: FAIL (not proven). Code uses card, avatar, chargesButton; copy is in T tables. No browser render against prototype.html was done.
- Confirm: guarded update `subscription_link_id`, `manual`, `eq auto`, `is null`, dataChanged, toast: PASS (test "Confirm updates ids").
- Not this writes nothing; ask-one reused; Cancel writes nothing; (a) id and no-id paths; (b) null + manual + guard: PASS (tests "Not this", "follow-up Cancel", "answer (a)", "answer (b)"). (a) charge-update failure toast and item stays: PASS by code (sub-amount-suggest.js L97-98), no test.
- Busy blocks double click; failed write toast, nothing changes: PASS (test "failed write"; busy guard L63, L88). No double-click test.
- Card not in badgeCount: PASS (review-missing-calc.js L27-28; test "badge ignores H").
- Charges show on Subscriptions after Confirm: FAIL (partial). `linkedCharges()` (web/data.js L93-94) filters `kind = 'charge'`, so linked refunds and declined rows are hidden while Review counts them as "n charges".
- Tests pass and graphify update ran: PASS.

**323 tests**
- Calc cases (12 tests) and smoke/card cases (12 tests) match every listed criterion: PASS.
- Made-up fixtures only (SHARED BILL, App One/Two/Three, EGP 42.99/99): PASS.
- Suite passes: PASS.

**324 should-fix, confirmed fixed**
- Focus after item disappears (`focusAfter`, sub-amount-suggest.js L48-58): PASS (tests "after the item goes", "after the last item goes").
- Candidate read paged with range and order by id (review-missing.js L58-66): PASS (test "candidate read pages").
- Toast uses new link name (`onClose(id, name)` in subscription-link.js): PASS (test "answer (a)" expects "Created App Three").
- Residual, not fixed, not a 321-323 criterion: the success toast counts all txIds even if the guard skipped rows changed meanwhile. Calc: a null transaction amount compares equal to a link amount of 0 (`Number(null) === 0`).

**320 design** (`docs/design/sub-amount-suggest/`)
- DESIGN.md and prototype.html/js/css present; prototype has dark, ar/rtl, steps (ask, link, charges), made-up merchant: PASS (files only, not rendered).
- Position, title, help line, per-item copy, Arabic plurals: PASS (DESIGN.md L8-22).
- Item parts and the three toasts: PASS (DESIGN.md L15-31).
- Not this follow-up in prototype, no forked dialog: PASS (DESIGN.md L33-37).
- New shared options named (only skipLabel): PASS (DESIGN.md L44-47; diff matches).
- Busy, error, focus, keyboard, screen-reader: PASS (DESIGN.md L49-56).
- Empty state: PASS (DESIGN.md L8, L52).
- Owner approval date present: PASS (DESIGN.md L3, "Approved: 2026-12-04").
- Task Status/Result updated: FAIL. 320 still says "awaiting owner approval" and "Approval line ... PENDING". Needs the designer to record the approval in 320.

**325**
- Owner approval date in DESIGN.md: PASS.
- `node --test web/tests/` passes: PASS.

**To clear the verdict**
1. Browser check of the live card against prototype.html (EN/AR, light/dark, narrow/wide), or record it as a known gap with the owner.
2. Decide: include refund and declined in `linkedCharges()` (planner/owner call, touches Subscriptions), or word 322.7 as charge-only.
3. Update 320 Status and Result to approved 2026-12-04.
Then re-run 325.

- Re-check 2026-12-04 (main session): card H checked on production after deploy 2561520. It renders after D with 14 suggestions, logos, plan, count line and both buttons, with no console errors. linkedCharges stays charge-only (owner default). 320 Status is fixed. PASS.
