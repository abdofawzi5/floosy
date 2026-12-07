# 442 — Design: reviewed flag (Review page section, locked detail dialog)

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** 441

## Goal
Design how the owner marks one transaction reviewed on the Review page, and how a reviewed transaction looks and is unlocked on the Transactions page. The owner approves before 443-445 start.

## Context (read only these)
- CLAUDE.md (one shared component per UI element), `ui-ux-first` skill
- web/src/pages/review/index.tsx, web/src/features/review/* (current inbox is uncategorised merchants + MissingSection)
- web/src/features/transactions/TransactionDetail.tsx, TxDetailTags.tsx, TransactionList.tsx
- web/src/components/ (reuse first: TxRow, ListRow, IconActionButton, Notice, Chip, Switch, Toast, ConfirmDialog, GroupBlock, Card)
- docs/design/ (existing feature folders for format)

## Acceptance criteria
- [ ] `docs/design/reviewed-flag/DESIGN.md` + a clickable prototype in the same folder.
- [ ] Review page: an "Unreviewed transactions" section (where it sits beside the merchant inbox and missing cards, empty state, how many shown, sort); each row has one "Mark reviewed" action (no checkboxes, no bulk); what happens after (row leaves, toast; say whether Undo is offered there: the brief says undo only from the Transactions page, so default is no Undo on Review). The page's all-clear state counts this section.
- [ ] Transactions page: how a reviewed row is marked in the list; in the detail dialog, the reviewed state, a "Mark reviewed" / "Mark not reviewed" control, every edit control (category, note, tags, subscription link, worth-it, rate, manual-row edit and delete, SMS-row edits incl. hide) disabled with one short explanation (one Notice, not one per control).
- [ ] What other screens show when a write hits a reviewed row (e.g. subscription link-charges picker, check-in tags): the lock message in the existing error toast, or reviewed rows disabled. Pick one and list the screens.
- [ ] EN + AR copy for every new string; RTL checked.
- [ ] Lists which existing shared components are used and any option each needs; any new component is justified and named (one only if nothing fits).
- [ ] Owner approval recorded in Result (manager fills it).

## Out of scope
- Code in web/src. Bulk selection.

## Result
Design + prototype done in docs/design/reviewed-flag/ (DESIGN.md, prototype.html/.css/.js). Waiting for owner approval; manager records it here and in DESIGN.md. Open questions in DESIGN.md: row scope (2025+), nav badge, bulk-write lock behaviour.

- Owner approved the design on 2026-12-07, after moving the Unreviewed section to the top of the Review page.
