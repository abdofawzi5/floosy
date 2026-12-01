# 241 — Test: subscription charges, last paid, Review "what's missing"

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** verify FAIL (243): orphan charges test missing
- **Depends on:** 235, 236, 237, 238, 239, 240
- **Can run in parallel with:** 233

## Goal
Write and run tests for the web changes in 235–240. Use made-up data only.

## Context (read only these)
- Task files 235–240, `docs/design/subs-review-missing/DESIGN.md`
- `web/tests/` (existing style: `*-calc.test.mjs`, `screens-smoke.test.mjs`, `shared-components.test.mjs`)

## Acceptance criteria
- [ ] Tests for `review-missing-calc.js`:
  - each kept case;
  - empty input;
  - B and C never list the same subscription twice;
  - group order is right;
  - a shared (App Store) merchant.
- [ ] Tests for the charges filter rule: plain merchant; shared merchant, filtered by amount; orphan link.
- [ ] Shared-component tests for `ask-one` and the transaction row: domain validation (good, uppercase, `https://`, path, empty); Save disabled while saving; a failed save keeps the dialog open.
- [ ] Smoke test: Subscriptions and Review render with made-up rows. A stopped row shows "Last paid", and one with no `last_charge` shows no date.
- [ ] Made-up merchants, amounts and dates only.
- [ ] Tests pass: `node --test web/tests/`

## Out of scope
- Fixing production code. Report failures back to the matching executor task.

## Result
Tests added (web/tests/): review-missing-calc.test.mjs (each case, B/F no double, shared App Store, badgeCount); screens-smoke.test.mjs (Last paid shown/none, Review shared links once, charges dialog filter plain vs shared via recorded db calls, charges list + declined note, ask-one domain clean/reject/Save disabled/failed save keeps open/success closes, suggest button + validate). Added `lastChild` to the smoke DOM stub.
Not covered: orphan link has no charges button (needs a line() click path; not asserted); browser check skipped (no Playwright installed, app needs live Supabase auth). No production bugs found.
`node --test web/tests/`: 217 pass, 0 fail.

## Verification (243, verifier, 2026-12-01)
- FAIL on one bullet: "Tests for the charges filter rule ... orphan link". No test covers the orphan case (the 241 Result says so). Fix in a test task: assert that an orphan link renders no charges button and opens no query.
- Other bullets PASS: calc tests (web/tests/review-missing-calc.test.mjs), charges filter plain vs shared (screens-smoke.test.mjs:345-368), ask-one domain and Save disabled and failed save (:371-384), Last paid (:320-330), made-up data.
- `node --test web/tests/`: 221 pass, 0 fail.

Fixes for 243: added smoke test "orphan link row has no charges button; a normal row has one" (web/tests/screens-smoke.test.mjs). 218 pass, 0 fail.
Tester follow-up (2026-12-01): that test now also presses any orphan charges button and asserts no v_transactions query after render (db.from recorded). 224 pass, 0 fail.
