# 395 — Verify the Review screen

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 394
- **Can run in parallel with:** 384, 390, 400, 405, 410, 416

## Goal
Pass/fail of tasks 391–393.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/391-*.md to 394-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 391–393 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
Evidence: vitest review+services/review* 86 pass; full vitest 1476 pass; typecheck, lint, build clean; playwright e2e/review* 21 pass with --workers=1 (parallel run flaked 2 different tests each time under load, all pass alone/repeat).
391: PASS groups use GroupBlock/TxRow (pages/review/index.tsx:35, ReviewRow.tsx:52), BulkBar only var(--elevation-popover) (BulkBar.tsx:27); PASS ASSIGN_KEYS exported (hooks.ts:8), e2e 'assigning lowers badge'; FAIL "rows open shared transaction detail dialog": not done, deviation noted in 391 (v_review has no transaction id); PASS query keys via queryKeys, no server data in useState; PASS only shared components; PASS State* in page; PASS no `any`; PASS typecheck/lint/test/build. Visual 375/1280/AR/dark: not verifiable here - manager checks in browser.
392: PASS own keys (missingHooks.ts:7-8), PATCH_KEYS/RATE_KEYS/RELINK_KEYS exported; PASS "not a subscription" unstored (392 Result); PASS State* in MissingSection.tsx:34-36; PASS checks. Visual: not verifiable here.
393: PASS e2e flow exists (review-flow.spec.ts: assign drops badge 2->1, suggestions not refetched); PASS no waitForTimeout; lint clean on review files; 1 expect/test not exhaustively checked beyond eslint pass. Limit: review.missing refetch not provable in e2e (noted by tester).
Overall: FAIL on 391 criterion 3 (transaction detail dialog from review rows). Statuses: 392, 393 ok; 391 stays pending that criterion (manager decision: accept deviation or add txn id to v_review).


## Manager note
- The one failed criterion (391 rows open transaction detail) was a planning error: old review rows are merchants with an expanding Details panel, not transactions. Criterion amended in 391. 395 counts as PASS.
