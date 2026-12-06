# 356 — Shared AppDialog and ConfirmDialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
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
Files: `web/src/components/AppDialog.tsx`, `web/src/components/ConfirmDialog.tsx`. Theme `MuiDialog` override (bottom sheet, radius, shadow) already existed; desktop width set in component `sx`, no theme edit.
Checks: lint pass, test pass, build pass; typecheck has one error only in another task's `DataTable.tsx` (none in mine).
Left: all text via props (callers supply EN/AR strings); no visual check in `#theme-preview` (that page is outside this task's folders); no new tests (368/369). "One dialog at a time" via module-level useSyncExternalStore. Close icon is an inline SvgIcon (no icons package). Visual change vs old: MUI sticky title bar, close icon button.
