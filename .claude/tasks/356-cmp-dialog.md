# 356 — Shared AppDialog and ConfirmDialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 355
- **Can run in parallel with:** 357, 358, 359, 360, 361, 362, 363, 364, 366, 372

## Goal
One dialog component (head, body, footer) and one confirm dialog built on it.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/ui.js (openDialog, dialogHead, dialogShell, dialogFooter)
- web/dialogs/confirm-delete.js

## Acceptance criteria
- [ ] `src/components/AppDialog.tsx`: MUI Dialog; centred on desktop, bottom sheet on mobile (<900px); title, body, footer with one primary action and Cancel; Esc closes; focus trapped and returned; never opens on top of another dialog.
- [ ] `src/components/ConfirmDialog.tsx` composes `AppDialog`; outcome labels come from props (e.g. "Delete rule" / "Keep rule").
- [ ] Typed minimal props; no fetching, no screen text, no `src/features` import; all text and callbacks come in through props.
- [ ] Keyboard operable, visible focus, `aria-label` on icon buttons, 44px targets, works in RTL (checked in `#theme-preview`).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (368/369).
- Using the component in screens.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
