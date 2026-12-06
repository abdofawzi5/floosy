# 354 — Design: map tokens to the MUI theme and Tailwind config (owner approval)

- **Role:** designer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (owner approved 2026-12-06 in chat, parity mapping, no stop)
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
Files: `docs/design/mui-theme/DESIGN.md`, `docs/design/mui-theme/prototype.html` (links `web/tokens.css` live; theme/EN-AR/mobile-sheet toggles; live contrast table). Contrast for all on-colour pairs computed (light and dark), all pass; listed in DESIGN.md section 8.
Decisions: tokens.css stays the source (`?raw` parse into typed object, MUI `cssVariables` + colorSchemes, Tailwind aliases to the same CSS vars); drift caught by Vitest. Spacing: Tailwind `--spacing:4px` and MUI `spacing=4` give exactly the 7 tokens. Single breakpoint `md` = 900.
Left: owner approval (NOT recorded). Open points in DESIGN.md section 9 (11px tab label, 700 vs 600 option weight, Arabic heading line-height, MUI 9 selector and stylis-plugin-rtl spike in 355).
