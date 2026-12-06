# 429 — Outline icons everywhere; chips become Material 3 filter chips

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
Owner feedback (screenshot of TxDetail tags): icons look solid and unclear; the full-pill chips look bad. Owner chose option B ("M3 filter chip"), chips only (buttons 12px and cards 16px stay).

## Findings
- Every `AppIcon` renders solid: MUI SvgIcon CSS sets `fill: currentColor`, which beats the `fill="none"` attribute. Live check: attr `none`, computed fill = text colour.
- `--radius-chip: 999px` in web/tokens.css; Chip lives in web/src/components/Chip.tsx (+ TagChip / CategoryChip if they wrap it); theme override in web/src/theme/createAppTheme.ts (~L121).

## Acceptance criteria
- [ ] AppIcon draws outline (computed `fill: none`) everywhere, incl. inside chips, buttons, nav. Unit test proves the style rule (AAA, one expect).
- [ ] `--radius-chip` is 8px. Chip visual height 32px; tap target stays ≥44px (e.g. transparent hit area), no layout jump in lists.
- [ ] Colour chips (the `color` option: tags, categories): unselected = transparent fill, 1px neutral outline, normal text colour, the icon takes the chip's colour (contrast ≥3:1 on the surface in both themes; use existing color.ts `hexOf(mode)` helpers, add a tested helper if needed). Selected = tonal fill (theme secondary-container-like token), no thick outline, the leading icon is replaced by a check icon. `aria-pressed` unchanged.
- [ ] Status chips (`tone`) keep their coloured icon and neutral fill, only the shape changes.
- [ ] Still one Chip component: screens unchanged except where they hand-built a chip look (none expected). Update docs/design/mui-theme/DESIGN.md chip line.
- [ ] Unit tests updated/added (AAA, one expect, no waits). Pass: typecheck, lint, test, build, e2e in web/.
- [ ] Screenshots (Playwright, made-up data via e2e harness) of: TxDetail tags (light + dark), a status chip, Settings tags list. Saved under the scratchpad, paths in Result.
- [ ] Task file Status/Result updated; one WORKLOG entry.

## Result
- Files: web/src/components/AppIcon.tsx (sx fill none), Chip.tsx (M3 filter style, check when selected), web/src/services/color.ts (`isLegibleOnSurface`), web/src/theme/createAppTheme.ts (height 32, ::after 44px hit area), web/tokens.css (`--radius-chip: 8px`), docs/design/mui-theme/DESIGN.md; tests: AppIcon, Chips, ColourOption, color, e2e/components.spec.ts (chips excluded from the 44px box test, new test checks ::after height).
- Checks: typecheck, lint, test (1501), build, e2e (200) all pass.
- Screenshots: /private/tmp/claude-503/-Users-abdofawzi5-Workspace-floosy/e7c92632-807f-45df-8406-43286913217b/scratchpad/429/{tx-light,tx-dark,settings-tags}.png (status chip "Past" is in settings-tags).
- Polish: chip label 14px/500, logical M3 padding (theme), icon margin fixed, AppDialog body py-4 + footer divider (body scrolls; chips fully visible at scroll end). Screenshots retaken incl. tx-rtl.png (scrolled to end). All checks green.
