# 462 — Design: remove and restore an inherited tag in the transaction dialog

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** done (approved by owner 2026-12-21)
- **Depends on:** none
- **Can run in parallel with:** 459, 460, 461
- **Gate:** the owner approves this design before 463 starts.

## Goal
Design the "Inherited tags" section of the transaction dialog with a remove action per inherited chip, following
the owner's choice: each inherited chip gets a remove (X) button; a removed tag stays listed, struck through,
with a Restore button. Output `docs/design/inherited-tag-remove/DESIGN.md` plus a clickable prototype
(`prototype.html/.css/.js`, same shape as docs/design/reviewed-flag/).

## Context (read only these)
- web/src/features/transactions/TxDetailTags.tsx (current section: read-only chips with "From category / account" text)
- web/src/components/TagChip.tsx and web/src/components/Chip.tsx (the one shared chip; the design must be an option on it, not a new chip)
- docs/design/reviewed-flag/DESIGN.md (how a reviewed row disables tag toggles) and docs/design/date-range-tags/ (inherited chip states)
- web/src/i18n/txDetail.ts (existing wording)

## Acceptance criteria
- [ ] States shown: inherited chip with X; removed chip (struck through, muted) with Restore; reviewed row (X and Restore disabled, with the existing reviewed hint); saving; error.
- [ ] Says what the removal means in one line of help text (the tag no longer applies to this transaction: not in its tags, totals, or spending rule).
- [ ] Accessible: X and Restore are real buttons with labels naming the tag ("Remove tag X from this transaction", "Restore tag X"); focus order; screen-reader status message; touch target size.
- [ ] RTL (Arabic) layout shown; en and ar strings listed in DESIGN.md.
- [ ] Defines the TagChip option(s) needed (e.g. `onRemove`, `removeLabel`, `struck`), with no screen-specific text in the component.
- [ ] Prototype is clickable: remove, restore, reviewed toggle. Made-up tag names only.
- [ ] Owner approval recorded in Result before 463 starts.

## Out of scope
- Production code. Hand-tag toggles (unchanged). Other screens.

## Result
Design done: `docs/design/inherited-tag-remove/` (DESIGN.md, prototype.html/.css/.js). All states, RTL, a11y, en/ar copy, TagChip options (`onRemove`, `removeLabel`, `struck`) defined. Owner approval: 2026-12-21 (recorded by the main session; verifier relied on it, did not witness it).


### Verifier verdict (2026-12-21): PASS
Evidence: typecheck clean, lint clean, vitest 139 files / 1635 tests pass, full e2e 331 passed 0 failed. Screenshots (EN/AR, one inherited + one removed tag): /private/tmp/claude-503/s/074321502032/scratchpad/shot/tx-en.png, tx-ar.png. Not verified: SQL beyond the main session's live runs (17/17 RLS, 38/38 views); both SQL files not run end to end; real category_id of live transfer rows for the Transfers-out link.
