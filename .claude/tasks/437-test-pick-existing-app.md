# 437 — Tests: pick an existing app

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** todo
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
