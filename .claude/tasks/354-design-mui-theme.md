# 354 — Design: map tokens to the MUI theme and Tailwind config (owner approval)

- **Role:** designer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 338, 339
- **Can run in parallel with:** 340–353

## Goal
Decide how every token in `web/tokens.css` maps to MUI (palette, typography, shape, spacing, breakpoints, component overrides) and Tailwind, for light/dark and EN/AR RTL. The owner approves before any component task starts.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/tokens.css, web/style.css (component looks to keep), docs/design/dashboard/DESIGN.md
- .claude/skills/ui-ux-standards/SKILL.md §2, §3, §4, §6, §7

## Acceptance criteria
- [ ] `docs/design/mui-theme/DESIGN.md` has a table: token → MUI theme path → Tailwind name, for colours (light and dark), type scale (desktop/mobile), spacing (`--space-*` only), radii, `--elevation-popover`, motion, layout tokens and the 900px breakpoint.
- [ ] States how `tokens.css` stays the single source of truth (CSS variables via MUI `cssVariables`, or generated TS) and how drift is caught by a test.
- [ ] States the RTL approach (theme `direction`, Emotion RTL cache, Tailwind logical utilities, chart axis rule from ui-ux-standards §3) and Arabic type rules (font, line-height 1.7, no letter-spacing).
- [ ] Lists MUI component overrides needed for parity (button min height 44px, card 1px border no shadow, chip neutral fill, focus ring 3px primary, dialog = bottom sheet on mobile).
- [ ] A clickable prototype in `docs/design/mui-theme/` shows the controls (button, input, select, chip, switch, dialog, card, tabs, snackbar) in light/dark and EN/AR; contrast of every on-colour pair noted (≥4.5:1 text, ≥3:1 UI).
- [ ] **Owner approval recorded in Result** before task 355 starts.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Code in `web/src/`.
- Changing token values (only if the owner asks).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
