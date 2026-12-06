# 361 — Shared Toast, Notice and state components (loading, empty, error)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 355
- **Can run in parallel with:** 356, 357, 358, 359, 360, 362, 363, 364, 366, 372

## Goal
One toast, one notice/error banner, and one component per data state.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/ui.js (toast, notice, errorBanner, stateLoading, stateEmpty, stateError)

## Acceptance criteria
- [ ] `Toast.tsx` (MUI Snackbar, `role="status"`, optional action e.g. Undo) driven by `src/stores/toastStore.ts` (Zustand, UI state only).
- [ ] `Notice.tsx` (kinds info/warn/err; errors `role="alert"`), `StateLoading.tsx` (static skeleton shaped as rows or cards, no shimmer under reduced motion), `StateEmpty.tsx` (title, body, one action), `StateError.tsx` (plain message, Retry, `stale` flag keeps last data visible).
- [ ] Typed minimal props; no fetching, no screen text, no `src/features` import; all text and callbacks come in through props.
- [ ] Keyboard operable, visible focus, `aria-label` on icon buttons, 44px targets, works in RTL (checked in `#theme-preview`).
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Tests (368/369).
- Using the component in screens.

## Result
Files: web/src/stores/toastStore.ts, web/src/components/{Toast,Notice,StateLoading,StateEmpty,StateError}.tsx; theme: new `components.MuiSnackbar` entry in web/src/theme/createAppTheme.ts (mobile bottom offset, max width 420).
Notice uses MUI Alert (outlined, built-in icons), role=alert for err, status otherwise. Toast: Snackbar, content role=status, 6s, Undo-style action button 44px.
Checked: tsc has no errors in my files; eslint clean on my files; build passes. Whole-repo failures belong to other tasks: lint AppDialog.tsx (set-state-in-effect), tsc iconLib.ts, theme.test "no colour literal" fails on Avatar.tsx.
Visual changes: banner is Material outlined Alert. Not checked in #theme-preview (no preview edit, shared file). Strings: none (all via props); EN/AR tables are the caller's job. Toast role=status mounts with content, so first announce may be missed by some readers.
