# 323 — Test: amount-match subscription suggestions

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 322
- **Can run in parallel with:** none

## Goal
Cover the calc rules and the Review card writes with tests, made-up data only.

## Context (read only these)
- .claude/tasks/321-web-sub-amount-suggest-calc.md, .claude/tasks/322-web-review-sub-amount-suggest.md
- web/screens/sub-amount-suggest-calc.js, web/screens/review-missing.js
- web/tests/review-suggest-calc.test.mjs and web/tests/screens-smoke.test.mjs (existing patterns, `ROWS` fixtures, `mount`)

## Acceptance criteria
- [x] New `web/tests/sub-amount-suggest-calc.test.mjs`: unique match -> one suggestion with all ids, count, first/last; two links same price -> none; no matching price -> none; single-link merchant -> none; currency differs -> none; string amount `'42.99'` matches number `42.99`; source 'manual' or 'claude' and already-linked rows ignored; kinds outside charge/refund/declined ignored; null link amount ignored.
- [x] screens-smoke (or a new test file): Review shows the card for a made-up shared-bill merchant; Confirm sends the update with `subscription_link_id`, source 'manual' and the auto/null guard; "Not this" asks the follow-up and writes nothing yet; answer (b) sends null + 'manual' with the guard; answer (a) opens the link dialog and, once it closes with a new id, sends that id + 'manual' with the guard; closing it without an id writes nothing; badge count unchanged by the card; no card when there are no suggestions.
- [x] Only made-up merchant names, apps and amounts.
- [x] Tests pass: `node --test web/tests/`

## Out of scope
- Production code changes (report bugs back to the executor in Result).

## Result
Added web/tests/sub-amount-suggest-calc.test.mjs (12 tests, every calc criterion plus other-merchant, empty and sort order) and web/tests/sub-amount-suggest.test.mjs (12 tests: card text, Confirm write + guard, Not this writes nothing, Cancel, Continue with no answer, answer (b), answer (a) save with new id, answer (a) close without id, Arabic plural toast, loadMissing card H present/absent, badge ignores H). Real ask-one and subscription-link dialogs are driven through a DOM stub; db.from records every call.
`node --test web/tests/`: 395 pass, 0 fail. No production bugs found.
