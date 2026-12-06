# 355 — Build the MUI theme, RTL cache and Tailwind config from the approved design

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 354 (approved)
- **Can run in parallel with:** none

## Goal
Implement the approved token mapping so every later component gets its look from the theme.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- docs/design/mui-theme/DESIGN.md (approved)
- web/tokens.css, web/fonts/

## Acceptance criteria
- [ ] `src/theme/` exports `createAppTheme(mode, direction)`; values come from `tokens.css` as the design states (no duplicated hex/px).
- [ ] A drift test fails if a token used by the theme is missing from `tokens.css`.
- [ ] Emotion RTL cache is used when direction is `rtl`; Plex Sans / Plex Sans Arabic / Plex Mono load from the vendored `web/fonts/` (no external font host).
- [ ] Tailwind config exposes the spacing, breakpoints and colour roles from the design; logical utilities work in RTL.
- [ ] A dev-only `#theme-preview` route in `next.html` shows the themed controls for the owner, light/dark, EN/AR.
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Shared components (356+).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
