# 023 — Tokens: light-theme block, dark semantic colours, category palette

- **Role:** executor
- **Complexity:** normal   → model: sonnet (colour maths and contrast checks)
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** 015–022 (different files)

## Goal
`assets/design-tokens.css` and `.json` hold everything the dashboard needs, so the web build copies no derived colours from `prototype.css` and the manual light theme works on a dark OS.

## Context (read only these)
- `assets/design-tokens.css`, `assets/design-tokens.json`
- `docs/design/dashboard/prototype.css`: the colour-mix derivations near the top, and lines ~280–296 (`--pal-1..10`, `--gray`, `--other`)
- `docs/design/dashboard/prototype.html`: the light-theme shim only (search `data-theme`)
- `docs/design/dashboard/DESIGN.md` → "Data and token changes needed" items 9, 10, 14
- `docs/brand-guidelines.md` → section 1 (Colour palette)

## Do
1. Add `[data-theme="light"] { … }` with the light semantic values, placed after the dark media block so it wins on a dark OS (same specificity, so order decides).
2. Add dark values for `--color-success`, `--color-warning`, `--color-error`, `--color-info`, `--color-on-primary`, `--color-primary-hover`, `--color-primary-tint` and `--color-accent-text`. Use the hex that the prototype's colour-mix produces (srgb mix, 50% with the dark text token), computed exactly, in both the dark media block and `[data-theme="dark"]`.
3. Add `--pal-1..10` (light and dark values from `prototype.css`) and `--color-chart-gray` / `--color-chart-other` (the prototype's `--gray`/`--other` mixes, computed per theme to hex).
4. Mirror all of this in the JSON (`semantic`, `semantic-dark`, a new `palette` / `palette-dark` group) and add the new rows to `docs/brand-guidelines.md` section 1 with each contrast ratio.

## Acceptance criteria
- [ ] With `data-theme="light"` on a dark-OS browser (or `prefers-color-scheme: dark` emulated), the light values apply.
- [ ] Every new text colour is >= 4.5:1 on `--color-surface` and `--color-background` of its theme; every palette colour is >= 3:1 on the card surface in its theme. Ratios listed in Result (script output).
- [ ] `python3 -I -c "import json;json.load(open('assets/design-tokens.json'))"` passes.
- [ ] No existing token value changed; primitive scales untouched.
- [ ] Only the two token files and `docs/brand-guidelines.md` changed.

## Out of scope
- `prototype.css` or `prototype.html` (the design is approved; leave the shim).

## Result
Files: assets/design-tokens.css, assets/design-tokens.json, docs/brand-guidelines.md.
- `[data-theme="light"]` block placed after dark media block; dark values (mix 50% with dark text, computed to hex) in media block and `[data-theme="dark"]`; `--pal-1..10`, `--color-chart-gray/other` per theme; JSON `semantic` (+chart-gray/other), `semantic-dark`, `palette`, `palette-dark`.
- Ratios (script): all new dark text colours 5.60-8.37 on surface, 6.33-9.46 on bg; light unchanged. Palette >=3:1 on card: light 4.03-5.77, dark 3.83-4.92. Full table in brand-guidelines.
- Follow-up: light `--color-chart-other` darkened #929E9B -> #869390 (blend toward chart-gray): 3.19:1 on surface, 3.01:1 on background; 1.53:1 vs chart-gray #647570. Now passes 3:1. Updated in :root, [data-theme="light"], JSON, brand-guidelines.
- Browser check (headless Chrome, prefers-color-scheme: dark emulated via --force-dark-mode, tokens.css loaded): no data-theme -> --color-background #0E1F1B; data-theme=light -> #FBF8F3 (chart-other #869390); data-theme=dark -> #0E1F1B. Light beats dark media. PASS.
- JSON parses. No existing value changed.
