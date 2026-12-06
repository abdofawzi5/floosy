# 436 — Wire the picker into the three entry points

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** todo
- **Depends on:** 435
- **Can run in parallel with:** none

## Goal
Make each entry point do the right write when an existing app is picked.

## Context (read only these)
- web/src/features/review/useMissing.ts (case D ~L61, `answerNotThis`, `created`), missingHooks.ts (`useRelink`), services/reviewFixData.ts (`relinkCharges`)
- web/src/features/transactions/TransactionDetail.tsx (~L142, ~L203), web/src/features/subscriptions/dialogs.tsx

## Acceptance criteria
- [ ] Transaction detail: picking an app returns to the detail with that link selected (the same path a saved new link takes: `onSaved(linkId)` then `pickSub`); the per-transaction write stays the existing one (`subscription_link_source = 'manual'`).
- [ ] Review H: picking an app relinks `s.txIds` to it via the existing `relink` (guarded: still `auto` and unlinked). Reuses `created`; toast uses the app name. The other-app list excludes `s.link.id`. Decision: the picker lives in the dialog, so H needs no extra answer option in `notThisView` (one component, one place).
- [ ] Review D: behaviour per the owner's answer in 434 Result (see open question: merchant-level link). No second implementation of the picker.
- [ ] Mutations invalidate only their existing key arrays (`RELINK_KEYS`, link keys); no page reload.
- [ ] No schema change. If one turns out to be needed: new migration, security-sensitive, stop and report.
- [ ] Pass: typecheck, lint, test, build.

## Out of scope
- MCP server. Mac sync.

## Result
