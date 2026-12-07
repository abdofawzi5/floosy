# 438 — Review: pick an existing app

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** done (approved with should-fix items)
- **Depends on:** 437
- **Can run in parallel with:** none

## Goal
Read-only review of 435-437 against code-quality (one component per element, DRY, no fork of Combobox/SubLinkDialog, RLS/grants untouched, EN/AR parity).

## Context (read only these)
- The diff of 435-437; docs/design/pick-existing-app/

## Acceptance criteria
- [ ] Findings listed by severity; no critical open item.
- [ ] Confirms no schema/grant change, and guarded relink still prevents overwriting manual links.

## Out of scope
- Edits.

## Result
Review 2026-12-07 (reviewer, sonnet). No schema/grant/RLS file changed (git: nothing under supabase/ from 435-437). relinkCharges guard intact (source=auto AND link_id null), writes only subscription_link_id/source, never merchant_id. No critical.
Should-fix:
1. web/src/i18n/txDetail.ts `sub_new_h` (EN+AR) still "Opens a form..." while button reads "Link to a subscription"; aria-describedby (TransactionDetail.tsx:141) reads a mismatched hint. Use a new help string when links exist.
2. web/src/features/transactions/TransactionDetail.tsx:210 pick toast is announced via global Toast role=status outside the open modal detail dialog (still open after pick), so SR may miss it. Toast.tsx is pre-existing/unchanged; other toasts fire after dialog closes, so this is newly exposed. Fix: also show a Notice inside the detail dialog, or accept (visual toast is shown).
Nits:
3. useMissing.ts:37/72 dTake not cleared on cancel (dialogs.close from MissingSection:51). Harmless today (creating wins; D overwrites on next Yes; only D/H open a link dialog in Review) but stale ids; clear it in onClose.
4. `iso` duplicated (useMissing.ts:20, SubLinkDialog.tsx:46) beside existing `ltr`; export one helper.
5. SubLinkDialog.tsx:127 role=status node mounts with its text, so SR may not announce; render an empty live region always.
6. reviewFixData.ts:14 fetchAutoChargeIds hits PostgREST default 1000-row cap; negligible.
7. 0 ids case (D): button says "Link 0 charges"; consider disabling.
EN/AR parity ok (pk_*, lk_*, sub_link, sub_picked, all plural forms). One-component rule ok: Combobox gained `pinned` option (as designed), SubLinkDialog extended, no forks. Not run: tests.

## Review fixes
Findings 1-5 and 7 fixed; 6 (row cap) skipped on request.
1. New `sub_link_h` string (EN+AR); TransactionDetail uses it when saved apps exist. Test: `web/src/i18n/txDetail.test.ts`.
2. Detail dialog shows a `Notice` with `sub_picked` when `pickSub` names a saved app (toast kept).
3. `useMissing.closeLink` clears `dTake` and `creating`; MissingSection passes it as the dialog's `onClose`. Test added.
4. `iso` exported from SubLinkDialog.tsx; useMissing imports it.
5. "Form opened" `role="status"` line is always mounted while the picker shows, filled on "new" (`empty:sr-only` when empty).
7. `PickText.disabled`; Review D sets it when `ids` is empty. Test added.
Checks: typecheck, lint, vitest (1548) and e2e/pick-existing.spec.ts (14) pass.
