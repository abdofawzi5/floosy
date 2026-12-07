# 436 — Wire the picker into the three entry points

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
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
- [ ] Review D (owner decided 2026-12-06): picking an existing app relinks that merchant's charges that are still automatic and unlinked to the chosen link, through the same guarded `relink` write as H (look up the merchant's charge ids). Manual links stay. The chosen link's `merchant_id` is NOT changed. No second implementation of the picker.
- [ ] Mutations invalidate only their existing key arrays (`RELINK_KEYS`, link keys); no page reload.
- [ ] No schema change. If one turns out to be needed: new migration, security-sensitive, stop and report.
- [ ] Pass: typecheck, lint, test, build.

## Out of scope
- MCP server. Mac sync.

## Result
Files: `SubLinkDialog.tsx` (prop `onPick`: turns the picker on for a detected charge too; picking calls `onPick ?? onSaved`; `PickProps` type), `dialogs.tsx` (`SubDialogSlots` prop `pick?: PickProps`, spread on every link dialog), `useMissing.ts` + `MissingSection.tsx` (D and H), `TransactionDetail.tsx` (button "Link to a subscription" when saved apps exist; host toast on pick), `reviewFixData.ts` (`fetchAutoChargeIds`), i18n `review.ts` (`pk_*`), `txDetail.ts` (`sub_link`, `sub_picked`), `reviewMissingView.ts` (Plural type), tests `SubLinkDialog.test.tsx`, `reviewFixData.test.ts`.
D: "Yes" first reads the merchant's `v_transactions` charges (kind charge, source auto, no link), then opens the detected-row dialog with `onPick`; picking runs the guarded `relinkCharges` (RELINK_KEYS), toast `t_confirm`. Link `merchant_id` untouched. H: same `onPick`, exclude `s.link.id`, title/plural wording, warn; picking relinks `s.txIds`, toast `t_confirm` (saving a new link still uses `created`/`t_new`). Subscriptions-page detected row unchanged (no `onPick`).
Checks: typecheck, lint, test (1525 pass), build green; graphify updated.
Gaps: not clicked through in a browser; no hook-level test of useMissing (D/H wiring covered by typecheck + dialog tests only); D charge ids are read at "Yes" time, not re-read if the dialog stays open long (the guarded write protects).
