# 437 — Tests: pick an existing app

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 436
- **Can run in parallel with:** none

## Goal
Vitest and Playwright cover the picker and each entry point.

## Context (read only these)
- web/src/features/subscriptions/SubLinkDialog.test.tsx, web/e2e/fixtures/reviewFlow.ts, web/e2e/subscriptions.spec.ts, existing review e2e

## Acceptance criteria
- [ ] Vitest: picker hidden in edit mode and with no saved apps; picking calls `onSaved(id, name)` and writes nothing; "+ New" shows the form; `excludeLinkId` hides the app.
- [ ] Vitest: Review H pick relinks `s.txIds` to the picked link; relink guard unchanged.
- [ ] Playwright: Review D, Review H and transaction detail each: pick existing app, charge shows under that app. One more: "+ New" still creates (made-up data only).
- [ ] Arrange/Act/Assert, one `expect` per test, no time waits.
- [ ] Pass: `npm --prefix web run test`, `npm --prefix web run e2e`.

## Out of scope
- Production code.

## Result
Added: `web/src/features/review/useMissing.test.tsx` (19 tests: D Yes -> `fetchAutoChargeIds` -> pick -> `relinkCharges` with those ids, link merchant untouched, toasts, failure and relink_none; H pick excludes the suggested link and relinks `s.txIds`; "+ New" (`created`) keeps the old path and toast; "normal transaction" relinks to null). `web/e2e/pick-existing.spec.ts` (14 tests) and `web/e2e/fixtures/pickExisting.ts`: Review D, Review H, transaction detail (pick, toast, button rename, no write until Save, Save writes the link), "+ New" in D and the Subscriptions page detected row (no picker). Picker, `excludeLinkId`, edit-mode and no-app cases were already covered in `SubLinkDialog.test.tsx` (435/436).
Run: vitest 1544 pass; e2e 215 + this spec rerun 14 pass; lint, typecheck clean.
Notes (no production change made): (1) in Review D the "+ New subscription" path only creates the link (the detected-row dialog gets no `onSaved`), the merchant then matches charges itself; `dTake` is not cleared when D's dialog is closed or cancelled (stale, harmless today). (2) While the transaction dialog is open the toast live region is outside the modal, so `getByRole('status')` cannot see it (screen readers may not announce it).
