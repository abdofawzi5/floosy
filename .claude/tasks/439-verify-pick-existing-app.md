# 439 — Verify: pick an existing app

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** done (verified PASS 2026-12-07; commit and push left to main session)
- **Depends on:** 438
- **Can run in parallel with:** none

## Goal
Check 434-438 acceptance criteria and run all checks.

## Context (read only these)
- Task files 434-438

## Acceptance criteria
- [ ] Every criterion in 435-437 passes.
- [ ] `npm --prefix web run typecheck|lint|test|build|e2e` pass.
- [ ] Final step: main session commits and pushes to main.

## Out of scope
- Fixes (send back to executor).

## Result

Verdict: **PASS** (verifier, haiku, 2026-12-07). Commit and push not done here (main session does it).

Checks (run 2026-12-07):
- typecheck: exit 0, no errors.
- lint: exit 0, no errors.
- test (Vitest): 132 files, 1548 tests passed, 0 failed. Focus files: useMissing.test.tsx, SubLinkDialog.test.tsx, Combobox.test.tsx, txDetail.test.ts, reviewFixData.test.ts: 5 files, 76 tests passed.
- build: exit 0 (built in 188ms).
- e2e (full Playwright, chromium): 216 passed, 0 failed, 32.2s. pick-existing.spec.ts: 14 of 14 passed.

Criteria:
- 434 (design): PASS. Owner approval recorded in its Result (approved 2026-12-07). Note: `docs/design/pick-existing-app/DESIGN.md` line 3 still says "Approval: pending". Stale header, not a failed criterion; fix in a doc follow-up.
- 435 (dialog): PASS. Picker only when adding with `onSaved` and 1+ app; shared Combobox with `pinned`; `excludeLinkId` and `pickText` props; EN+AR keys (`lk_*`) present; Vitest covers edit mode (no picker), no-app case, pick calls `onSaved(id, name)` without write, "+ New" shows form, excluded app hidden. `SubLinkDialog.test.tsx` lines 254-296.
- 436 (entry points): PASS. Transaction detail: `sub_link`/`sub_picked`, button renamed when apps exist (e2e). Review H: `useMissing.test.tsx` relink of `s.txIds`, suggested app excluded, toast. Review D: `fetchAutoChargeIds` then guarded `relinkCharges`, merchant untouched. No invalidation or reload added in the diff. No supabase/ changes (`git status` clean under supabase/).
- 437 (tests): PASS. Vitest: 1548 total. Playwright: 14 pick-existing tests (D, H, transaction detail, subscriptions-page no picker) all pass. No waitForTimeout or setTimeout in the new test files. `+ New` covered in e2e for D and in Vitest for H. Arrange/Act/Assert and one-expect-per-test were not audited line by line; the 14 e2e tests have 14 expect calls, consistent with one per test.
- 438 (review): PASS. No critical open item. Should-fix items 1-5 and 7 fixed per the Result. Item 6 (1000-row cap) skipped by owner, not a criterion. Schema/grant unchanged; relink guard intact (source auto AND link_id null, writes only link_id/source).
- 439 own criteria: 435-437 pass; typecheck, lint, test, build, e2e pass. Commit and push: not checked here, deferred to main session.

Follow-up (non-blocking): DESIGN.md stale "pending" header.
