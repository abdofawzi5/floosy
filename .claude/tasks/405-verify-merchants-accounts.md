# 405 — Verify Merchants and Accounts

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 404
- **Can run in parallel with:** 384, 390, 395, 400, 410, 416

## Goal
Pass/fail of tasks 401–403.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/401-*.md to 404-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 401–403 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
PASS (2026-12-06, verifier). Evidence: vitest scoped 55/55; full vitest 1476/1476; playwright merchants*+accounts* 19/19; typecheck, lint clean; build ok.
401: merge RPC only via ConfirmDialog (MergeDialog.tsx:61, merchantsData.ts:29; e2e merchants.spec 'merge asks for confirmation...permanent', merchants-merge Back/Escape send no RPC) PASS. Invalidation arrays exported (features/merchants/hooks.ts:9-11) + mutationInvalidation.test PASS. Query keys from queryKeys, useState only UI state PASS. Shared components/state components (pages use StateEmpty/Loading/Error) PASS. No any/silencing as, EN+AR i18n present PASS. Gates PASS. Visual parity 375/1280 EN/AR light/dark: not verifiable here, manager checks in browser.
402: SAVE_ACCOUNT_KEYS (features/accounts/hooks.ts:8) = accounts.all, ref.accounts; e2e accounts-edit: label-only write, tag add/remove, refetch list not tags PASS. Other criteria as 401 PASS. Visual parity: not verifiable here, manager checks in browser.
403: tests Arrange/Act/Assert lint passes; e2e rename without reload, Cancel sends no RPC PASS; 14 added e2e + 22 vitest all green. Fixtures made-up (not deeply audited).
Review findings critical/major: none seen in task files. Tasks 401-403 may be set done pending manager visual check.
