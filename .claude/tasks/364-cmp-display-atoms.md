# 364 — Shared Money, Avatar and AppIcon

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 355, 346
- **Can run in parallel with:** 356, 357, 358, 359, 360, 361, 362, 363, 366, 372

## Goal
Atoms used by rows and cards: amounts, logos/avatars, icons.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md
- web/ui.js (bidi, moneyNode, avatar)
- web/icons.js, web/icon-lib.js, web/vendor/lucide
- web/format.js (money)

## Acceptance criteria
- [ ] `Money.tsx`: mono, tabular figures, `dir="ltr"`, sign text not colour alone, formatting from `format.ts`.
- [ ] `Avatar.tsx`: link logo > merchant logo > icon on colour, `data:` images only, `alt`/name for screen readers.
- [ ] `AppIcon.tsx`: renders a Lucide icon by stored name (the same names the DB stores; unknown name falls back), one stroke weight, `aria-hidden` unless labelled.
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
