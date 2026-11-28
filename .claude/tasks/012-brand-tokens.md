# 012 — Complete the brand design tokens

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 011 (approved)
- **Can run in parallel with:** anything that does not touch `assets/design-tokens.*`

## Goal
`assets/design-tokens.json` and `assets/design-tokens.css` hold every value in `docs/brand-guidelines.md`, not just the primitive scales.

## Context (read only these)
- `docs/brand-guidelines.md`: sections 1 (Colour palette), 2 (Typography) and 5 (Components)
- `assets/design-tokens.json`, `assets/design-tokens.css` (current state: primitive scales only; the semantic and component blocks are empty)

## Do
1. Keep the existing `primitive.color.{primary,secondary,accent}` scales unchanged.
2. Add semantic colour tokens that use the **exact hex values from the guidelines**, not values from the scales:
   - Light: `primary #0B5D4F`, `primary-hover #084539`, `primary-tint #DDF0EA`, `on-primary #FFFFFF`, `accent #E8B84A`, `accent-text #8A5A0B`, `background #FBF8F3`, `surface #FFFFFF`, `text #17302B`, `text-muted #4F625D`, `border #E4DED3`, `success #1E7A4C`, `warning #8A5A0B`, `error #B3261E`, `info #2A6F8F`.
   - Dark: `background #0E1F1B`, `surface #152A25`, `text #EDF3F0`, `text-muted #A9BDB7`, `primary #5CC4AE`, `accent #E8B84A`. Any other token keeps its light value.
3. Add typography tokens: the four font stacks exactly as written in section 2, the sizes, weights and line heights from its table (desktop and mobile), and `line-height-body-arabic: 1.7`.
4. Add component and spacing tokens from section 5: button radius 12px, button min height 44px, card radius 16px, icon tile radius 23%, spacing 4/8/16/24/32/48px.
5. JSON: use the same `{ "$value", "$type" }` format the file already uses, under `semantic`, `semantic-dark`, `typography`, `component`, `spacing`.
6. CSS: put light tokens in `:root` as `--color-*`, `--font-*`, `--text-*`, `--space-*`, `--radius-*`. Put the dark overrides in `@media (prefers-color-scheme: dark) { :root { … } }` and also in `[data-theme="dark"] { … }`.
7. Change the CSS header comment to: `/* Floosy design tokens. Source: docs/brand-guidelines.md. Edited by hand: do NOT re-run sync-brand-to-tokens.cjs (it overwrites semantic tokens with scale values). */`

## Acceptance criteria
- [ ] Every hex value in guidelines sections 1 and 5 appears in both files with the role given above.
- [ ] `python3 -c "import json;json.load(open('assets/design-tokens.json'))"` passes.
- [ ] No value is invented: every token traces to the guidelines or to the existing primitive scales.
- [ ] No other file is changed, except this task file and the WORKLOG.

## Result
- **Files changed:** `assets/design-tokens.json` (added `semantic`, `semantic-dark`, `typography`, `component`, `spacing`; `primitive` untouched), `assets/design-tokens.css` (header replaced; `:root` SEMANTIC filled with light colours; dark overrides in `@media (prefers-color-scheme: dark)` and `[data-theme="dark"]`; COMPONENTS, TYPOGRAPHY and SPACING blocks added). Plus this task file and the WORKLOG.
- **Checks:**
  - JSON check `python3 -c "import json;json.load(open('assets/design-tokens.json'))"`: PASS.
  - All 18 distinct hex values in guidelines sections 1 and 5 found in both files (script check).
  - Primitive scales not edited.
- **Acceptance criteria:** 1 PASS (18/18 hex values in both files); 2 PASS; 3 PASS (values only from guidelines; the only derived names are the CSS/JSON keys); 4 PASS (only the two token files and this task file/WORKLOG touched).
- **Naming choices (not given in the task, flagged for review):**
  - Sizes, weights and line heights are split by element and desktop/mobile, e.g. `text-h1-size-desktop`, `text-h1-weight`.
  - Spacing tokens are named by pixel value (`space-16`), not by scale index.
  - Button min height has no prefix in the task, so it is `--button-min-height` / `component.button-min-height`.
  - Mobile sizes are separate tokens only; no media query applies them.
- **Not done:** did not run `sync-brand-to-tokens.cjs` (the task says not to). No graphify update, since no code changed.
