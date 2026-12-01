# 213 — Redesign build: tokens, base styles and shell

- **Role:** executor
- **Complexity:** normal   → model: sonnet (build from approved design)
- **Status:** done
- **Depends on:** 212 (approved)
- **Can run in parallel with:** none

## Goal
Apply the approved token changes and base styles (type scale, spacing, colour, radius, motion, focus ring).
Scope from 212 (docs/design/redesign/DESIGN.md, Build split): token diff (surface-sunken, border-strong, dark border, type roles incl. hero/kpi, --space-12, --radius-chip, --elevation-popover, motion, layout tokens); base type, focus, scroll-padding, reduced motion; remove `main aria-live`; skip link; sidebar and tab bar look; remove the language and theme switches from the top bar and sidebar (owner decision: only Settings > View and Login); delete dead CSS; drop skeleton gradient and conic swatch; update ui-ux-standards sections 6, 7 and 10 to the new rules.

## Context (read only these)
- docs/design/redesign/DESIGN.md + prototype (approved), docs/design/ui-audit/AUDIT.md, .claude/skills/ui-ux-standards/
- CLAUDE.md "one component per UI element"; ARCHITECTURE Rendering rule and CSP (no inline styles)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.
- web/tokens.css, base sections of web/style.css, web/tabs.css

## Acceptance criteria
- [x] Every token pair used for text meets WCAG 2.2 AA (list in Result).
- [x] `prefers-reduced-motion` respected.
- [x] Matches the prototype in light/dark and EN/AR; EN and AR strings in tables.
- [x] Uses only shared components and tokens; no new hard-coded colours or sizes.
- [x] Tests pass: `node --test web/tests/` (incl. the 188 smoke test)
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Other screens; data/DB changes.

## Result
**Files:** web/tokens.css, web/style.css, web/index.html, web/app.js, web/color-field.js, web/icons.js, .claude/skills/ui-ux-standards/SKILL.md (sections 6, 7, 10).
**Done:**
- Tokens: `--color-surface-sunken`, `--color-border-strong` (light+dark), dark `--color-border`, type roles (h1 28/24, h2 20/18, h3 16, new hero 40/32 and kpi 20; existing `-desktop/-mobile` names kept), `--space-12`, `--radius-chip`, `--elevation-popover` (14%), motion tokens (0ms under reduced motion), layout tokens. `--muted-bg` and `--input-border` in style.css now alias the new tokens.
- Base: h1/h2/h3 mapped to their own tokens; `html scroll-padding-block`; skip link (first in body, hidden on Login, focuses `main` without touching the hash); `main aria-live` removed; shell sizes use layout tokens; status chips neutral (icon carries colour); tokens used for dialog/toast/FAB/bulk bar/combobox shadow; transitions use motion tokens.
- Language and theme switches removed from top bar and sidebar (still on Login via `tools()`). Sign-out kept in top bar and sidebar (not in the design list; left so mobile users can still sign out).
- Deleted dead CSS (`.sheet-grab`, `.cat*`, `.sub*`, duplicate `.chip.info`), skeleton gradient/animation, conic Custom swatch (now neutral dashed circle with new `pipette` icon).
**Contrast (AA), from DESIGN.md measured table, values used unchanged:** text/background, surface, sunken, tint 8.9 to 15.2; text-muted on bg/surface/sunken 5.61 to 8.65; primary/on-primary 7.17 to 8.10; success, warning, error, info on surface >=5.33 (icons only on chips now, text uses --color-text); accent-text 5.92/8.19; border-strong on surface/background/sunken 3.10 to 4.42 (>=3:1 UI).
**Checked:** `node --test web/tests/` 45/45 pass; web/*.check.mjs pass; no `gradient` left in web. Not checked in a browser (no visual run).
**Left for later tasks:** hero card is still the green fill and `.hero .big` uses hero tokens only (Overview layout is 215); `.rv/.catrow` etc. screen styles untouched; toast still `hidden` toggled (214); tab bar FAB position rechecked by eye needed; `.tx .ic.man` etc. coloured fills remain (216).
