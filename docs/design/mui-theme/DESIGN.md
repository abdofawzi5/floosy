**Approved:** 2026-12-06 — owner approved the parity mapping in chat without viewing the prototype, to run the migration straight through. Open points in §9 take the designer's defaults (bottom-tab label 12px, selected option weight 600, Arabic headings keep token line-heights); owner reviews the look at final verify.

# MUI theme and Tailwind mapping (task 354)

Prototype: `docs/design/mui-theme/prototype.html` (open in a browser; toggles theme, EN/AR, forced mobile sheet; contrast table is computed live from `web/tokens.css`).
Scope: visual parity with the approved dashboard (`docs/design/dashboard/DESIGN.md`, `web/style.css`). No token value changes, no redesign. Style stays **Calm minimal**: flat, 1px borders, one shadow, no gradients.

## 1. Single source of truth
- `web/tokens.css` is the only place a token value lives. `web/index.html` loads it as a normal stylesheet, so CSS variables, the `prefers-color-scheme` block and the `[data-theme]` blocks keep working unchanged.
- MUI needs real colour values (`augmentColor`, `alpha`, contrast helpers), so `src/theme/tokens.ts` imports the file with Vite `?raw`, parses `:root`, `[data-theme="light"]` and `[data-theme="dark"]` into a typed `Tokens` object, and `buildTheme()` reads only from it. No generated file to forget, no hex literal in `src/theme/`.
- MUI `cssVariables` is on, with `colorSchemes: { light, dark }` and `colorSchemeSelector: '[data-theme="%s"]'`, so MUI's `--mui-palette-*` follow the same attribute as `tokens.css`. The theme store sets `data-theme` on `<html>` and calls MUI `setMode` in one action; "system" removes the attribute and both follow the OS media query. (Selector syntax to be confirmed against MUI 9 in task 355.)
- **Drift test** (Vitest, `src/theme/theme.test.ts`, one assert per test): (a) every palette value of both schemes equals the parsed token; (b) `src/theme/` and `src/**/*.tsx` contain no `#rrggbb`, `rgb(`, or `px` spacing outside the theme folder (file scan); (c) every token named in the tables below exists in `tokens.css`; (d) every on-colour pair in section 8 meets its ratio, computed from the parsed tokens. Changing a value in `tokens.css` updates the theme with no code edit; renaming or deleting one fails (c).
- Tailwind 4 aliases (below) point at the same CSS variables, so Tailwind never holds a value either.

## 2. Colour (light and dark)
Values are the tokens; the table gives the mapping, not new values. Same mapping for both schemes (the dark values come from the `[data-theme="dark"]` block).
| Token | MUI theme path | Tailwind name (`@theme inline`) |
|---|---|---|
| `--color-primary` | `palette.primary.main` | `bg-brand` / `text-brand` / `border-brand` |
| `--color-primary-hover` | `palette.primary.dark` | `bg-brand-hover` |
| `--color-primary-tint` | `palette.primary.light`, `palette.action.selected` | `bg-brand-tint` |
| `--color-on-primary` | `palette.primary.contrastText` (also error/success/warning/info `contrastText`) | `text-on-brand` |
| `--color-text` | `palette.text.primary`, `palette.secondary.main` (Floosy has no second hue; do not use `color="secondary"`) | `text-ink` |
| `--color-text-muted` | `palette.text.secondary` | `text-ink-muted` |
| `--color-background` | `palette.background.default`, `secondary.contrastText` | `bg-canvas` |
| `--color-surface` | `palette.background.paper` | `bg-panel` |
| `--color-surface-sunken` | `palette.surfaceSunken` (custom), `palette.action.hover` | `bg-sunken` |
| `--color-border` | `palette.divider` | `border-line` |
| `--color-border-strong` | `palette.borderStrong` (custom; inputs, switch, outline controls) | `border-line-strong` |
| `--color-success / -warning / -error / -info` | `palette.success / warning / error / info .main` | `text-ok / warn / bad / info` |
| `--color-accent`, `--color-accent-text` | `palette.accent.main`, `palette.accent.text` (custom) | `bg-gold`, `text-gold-ink` |
| `--pal-1..10`, `--color-chart-gray`, `--color-chart-other` | `palette.chart[0..9]`, `.chartGray`, `.chartOther` (custom, for chart task) | `fill-chart-1..10` via `@theme inline` |
| disabled | `palette.action.disabledOpacity = 0.55` (parity with `.btn[disabled]`) | `opacity-55` |
| scrim | `palette.scrim` = `color-mix(text 50%, transparent)` computed in CSS, used by `MuiBackdrop` | `bg-scrim` |

Custom keys are added by TypeScript module augmentation (`Palette`, `PaletteOptions`), not casts. Soft status backgrounds (`color-mix(... 13%, surface)`) stay a CSS `color-mix` in the component override, not a new token.

## 3. Type scale
`typography.htmlFontSize = 16`; sizes in `rem` (px / 16) so text zooms (SC 1.4.4). Base = mobile, `md` up = desktop. `fontFamily = var(--font-body)`; mono variants use `var(--font-mono)` with `fontVariantNumeric: tabular-nums`. Weights: only 400, 600, and 500 for caption (`fontWeightRegular 400`, `fontWeightMedium 500`, `fontWeightBold 600`). Every variant sets `letterSpacing: 0` and `textTransform: none`.
| Role | Tokens (mobile / desktop) | MUI variant | Tailwind |
|---|---|---|---|
| Hero | 32 / 40, 600, lh 1.15, mono | custom `hero` | `text-hero` |
| H1 | 24 / 28, 600, lh 1.25 | `h1` | `text-h1` |
| H2 | 18 / 20, 600, lh 1.3 | `h2` | `text-h2` |
| H3 | 16 / 16, 600, lh 1.35 | `h3` | `text-h3` |
| KPI | 20 / 20, 600, mono | custom `kpi` | `text-kpi` |
| Body | 16 / 16, 400, lh 1.5 (Arabic 1.7) | `body1` | `text-base` |
| Small | 14 / 14, 400, lh 1.5 | `body2` | `text-sm` |
| Caption | 12 / 12, 500, lh 1.4 | `caption` | `text-xs` |
| Button | 16, 600 | `button` | n/a |
`h4..h6`, `subtitle*`, `overline` are unused: map `h4-h6` to H3, `subtitle1` to body, `subtitle2` to small, `overline` to caption so no MUI default can leak. Tailwind `@theme` sets `--text-hero`, `--text-h1`... with matching `--line-height`. Tailwind's default `text-lg` etc. are cleared (`--text-*: initial` first) so only the scale exists.

## 4. Spacing, radii, elevation, motion, layout, breakpoint
| Token | MUI | Tailwind |
|---|---|---|
| `--space-4/8/12/16/24/32/48` | `theme.spacing(n)` with `spacing = 4` gives 4n px, so only n = 1, 2, 3, 4, 6, 8, 12 are allowed (lint/test rejects other n in `sx`/`spacing()`) | `--spacing: 4px` (v4 multiplier), so `p-1 p-2 p-3 p-4 p-6 p-8 p-12` equal the seven tokens. Other steps (`p-5`, `p-7`...) are banned by a test that scans class names. |
| `--radius-button` 12 | `shape.borderRadius = 12`; button, input, select, menu, snackbar | `rounded-ctl` (`--radius-ctl: var(--radius-button)`) |
| `--radius-card` 16 | `MuiPaper`/`MuiCard`/`MuiDialog` override | `rounded-panel` |
| `--radius-chip` 8 | `MuiChip` override | `rounded-pill` |
| `--radius-icon-tile` 23% | `theme.shape.iconTile` (custom string) | `rounded-tile` |
| `--elevation-popover` | `shadows` = 25 x `none`; the token is applied only by `MuiMenu`, `MuiPopover`, `MuiDialog`, `MuiSnackbarContent` paper overrides and the FAB | `shadow-popover` |
| `--motion-fast` 120ms, `--motion-base` 200ms | `transitions.duration`: shortest/shorter/leavingScreen 120, short/standard/complex/enteringScreen 200 (numbers parsed from the token) | `duration-fast`, `duration-base` |
| `--ease-standard` | `transitions.easing.easeInOut/easeOut/easeIn/sharp` all = the token's bezier | `ease-standard` |
| reduced motion | global `@media (prefers-reduced-motion: reduce){*,*::before,*::after{transition-duration:0ms!important;animation-duration:0ms!important}}` in `src/index.css` (the `--motion-*` vars already go to 0 in `tokens.css`; MUI gets numbers, so the CSS rule is what stops it) | same rule |
| `--topbar-h 56`, `--tabbar-h 64`, `--sidebar-w 240`, `--avatar-size 40`, `--button-min-height 44` | read as `var(--...)` in `sx`; not duplicated in the theme | `h-topbar`, `h-tabbar`, `w-sidebar`, `size-avatar`, `min-h-tap` (via `--spacing-*` aliases) |
| `--content-max 1080`, `--reading-max 720` | `var(--...)` in `sx` | `max-w-content`, `max-w-reading` (`--container-*`) |
| breakpoint 900px | `breakpoints.values = { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 }`; only `md` is used (mobile first, `up('md')` = desktop; mobile sheet = `down('md')`). 900 is MUI's default `md`. | `--breakpoint-*: initial; --breakpoint-md: 900px;` so `md:` is the only breakpoint |
Tailwind alias rule: Tailwind names that equal a `tokens.css` variable (`--color-primary`, `--radius-button`) would be circular in `@theme inline`, so every Tailwind key is an alias with a different name that points at the token (`--color-brand: var(--color-primary)`). Class names are Tailwind's job (layout, spacing, breakpoints only, per the migration rules); colours in classes are only for layout chrome (borders, backgrounds of page shells).

## 5. RTL and Arabic
- `createTheme({ direction })` built per language by `buildTheme(lang)`; `<html lang dir>` set by the language store (SC 3.1.1, W3C: `lang` does not set direction). Layout components never read `dir` themselves.
- Emotion RTL: one `createCache` per direction (`key: 'mui'` LTR, `key: 'muirtl'` with `stylisPlugins: [prefixer, rtlPlugin]` from `stylis-plugin-rtl`), chosen by language inside `CacheProvider`. Needs two new dependencies (`stylis`, `stylis-plugin-rtl`) in task 355.
- Rules for our own styles: logical properties only (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `border-s`); `sx` uses `marginInlineStart` etc. Never `left`/`right`; the RTL plugin is a safety net for MUI internals only. Anything that must not flip (Money, IDs) is wrapped by the shared `Money` component with `dir="ltr"` (`unicode-bidi: isolate`).
- Mirror: layout, sidebar side, chevrons, progress, tab order. Do not mirror: logos, clocks, numbers.
- **Charts (ui-ux-standards section 3 decision):** time axis runs inline-start to inline-end (flips in RTL); legends and tooltips use logical placement; numeric tick labels stay LTR.
- Arabic type: `--font-arabic` already follows Latin in `--font-body`; body line-height `1.7` (`--text-line-height-body-arabic`) set by `buildTheme('ar')` for `body1`, `body2`, `caption`, `button`; headings and hero keep their token line-heights (parity with `style.css`; flagged below); `letterSpacing: 0` on every variant plus `html[lang="ar"] *{letter-spacing:0!important}` kept in `index.css`; no italics, no uppercase. Inputs and merchant names use `dir="auto"`. Test with the longest string: no fixed-width labels.

## 6. MUI component overrides (`components` in the theme)
| Component | Override (parity source in `style.css`) |
|---|---|
| `MuiButtonBase` | `disableRipple: true` (calm; hover/focus colour change is the feedback). Global `:focus-visible` ring: 3px `--color-primary`, offset 2px (`MuiCssBaseline`). |
| `MuiButton` | `minHeight: var(--button-min-height)` (44), radius `--radius-button`, padding 8/16, weight 600, size 16, no uppercase, `disableElevation`. contained: primary / on-primary, hover `primary.dark`. outlined: 1px primary border, hover `primary-tint` fill. text: hover `primary-tint`. outlined error = the danger button (1px error border, 13% error mix on hover). Disabled opacity .55. |
| `MuiIconButton` | 44 x 44, `aria-label` required (TS prop type). |
| `MuiCard` / `MuiPaper` | `variant: 'outlined'` default: `1px solid var(--color-border)`, radius 16, no shadow, background surface; `CardContent` padding 16 (`--space-16`). |
| `MuiChip` | radius 8, height 32 (hit area 44 via a transparent `::after`), background `surfaceSunken`, text `text.primary`, 12px / 600, padding 2px 8px. Status chips (shared `StatusChip`) are neutral; only the icon takes the semantic colour. Colour chips are Material 3 filter chips: unselected = transparent, 1px `borderStrong` outline, icon in the chip colour (falls back to text colour under 3:1 on the surface); selected = `primary-tint` fill, no outline, primary text, leading icon replaced by a check. |
| `MuiOutlinedInput`, `MuiSelect` | min height 44, radius 12, padding 8/12, background surface, 1px `borderStrong` border (hover same, focus 2px primary), `aria-invalid` = 2px error border plus a text message with icon (not colour alone). Font 16 (no iOS zoom). Select menu paper: popover shadow, radius 12; selected item weight 600. |
| `MuiInputLabel` / `MuiFormLabel` | label sits above the control (static, no float, no notch): 14px / 600, `text.primary`. Helper text 14px muted; error text 14px error with icon. |
| `MuiSwitch` | 44px hit area, track 44 x 26 (off: `surfaceSunken` fill + 2px `borderStrong`; on: primary), thumb 16px (off: `borderStrong`; on: `on-primary`), focus ring 3px primary. Always paired with a visible label (`FormControlLabel`), `role="switch"`. |
| `MuiTabs` / `MuiTab` | min height 44, no uppercase, label 16 / 500 muted, selected 600 primary, indicator 3px primary, hover `surfaceSunken`. |
| `MuiBottomNavigation` (mobile bar) | min height `--tabbar-h`, top border 1px, selected primary with 3px top indicator, label 11px is out of scale: use caption 12 (deviation, see below). |
| `MuiDialog` | desktop: width `min(520px, 100% - 32px)`, radius 16, popover shadow, backdrop scrim. **Mobile (`down('md')`) = bottom sheet**: `container alignItems:flex-end`, paper `margin:0; width:100%; maxWidth:none; maxHeight:94vh; borderRadius:16px 16px 0 0`, slide-up transition (instant under reduced motion). Title bar sticky with 1px bottom border, 44px close button, footer buttons `flex:1 1 auto`. Focus trap, Esc, and focus return are MUI defaults (keep on). Never a dialog on a dialog. |
| `MuiSnackbar` / `SnackbarContent` | background `text.primary`, colour `background.default`, radius 12, popover shadow, padding 12/16, max width 420, centred; mobile offset `bottom: calc(var(--tabbar-h) + 76px)`; action button min 44, underlined. Uses `role="status"` (slot prop; MUI default `alert` is wrong for non-errors, SC 4.1.3); errors use `role="alert"`. |
| `MuiMenu` / `MuiPopover` | popover shadow, radius 12, 1px border. |
| `MuiBackdrop` | `palette.scrim`. |
| `MuiTooltip` | text-colour background, background-colour text, 12px, radius 8. |
| `MuiSkeleton` | `animation: false` (static; shimmer is optional and off), fill `surfaceSunken`. |
| `MuiLink` | primary, underline always (colour is not the only cue). |
| `MuiCssBaseline` | `html{scroll-padding-block: calc(var(--topbar-h) + var(--space-16)) calc(var(--tabbar-h) + var(--space-16))}` (`var(--space-16)` only at `md`), `body` line-height, focus-visible ring, `[lang=ar]` rules, reduced-motion rule. |

## 7. Parity map: old class to MUI
`.btn-primary/-secondary/-ghost/-danger` = `Button` contained / outlined / text / outlined error; `.input`, `select.input` = `OutlinedInput`/`Select`; `.card` = `Card`; `.chip` = `Chip`; `.seg` (segmented) = `ToggleButtonGroup` (44px, selected primary fill, 1px `borderStrong` outline); `dialog` = `Dialog`; `.toast` = `Snackbar`; `.tabs` (bottom bar) = `BottomNavigation`; settings tabs = `Tabs`. The shared combobox (`combobox.js`) is its own task and keeps its behaviour; it only consumes this theme.

## 8. Contrast of every on-colour pair
Computed from `tokens.css` (WCAG relative luminance). Text needs 4.5:1, UI components 3:1 (SC 1.4.3, 1.4.11). All pass. The prototype and the drift test recompute them.
| Pair | Light | Dark | Need |
|---|---|---|---|
| text / background | 13.27 | 15.18 | 4.5 |
| text / surface | 14.06 | 13.44 | 4.5 |
| text-muted / background | 6.12 | 8.65 | 4.5 |
| text-muted / surface | 6.49 | 7.66 | 4.5 |
| text-muted / sunken (chip, hover) | 5.61 | 8.31 | 4.5 |
| text / sunken | 12.16 | 14.57 | 4.5 |
| on-primary / primary (contained button) | 7.80 | 8.10 | 4.5 |
| on-primary / primary-hover | 10.93 | 9.46 | 4.5 |
| primary / surface (outline button, link, tab) | 7.80 | 7.17 | 4.5 |
| primary / background | 7.36 | 8.10 | 4.5 |
| primary / primary-tint (selected chip, hover) | 6.58 | 4.75 | 4.5 |
| text / primary-tint | 11.86 | 8.90 | 4.5 |
| text-muted / primary-tint | 5.48 | 5.07 | 4.5 |
| accent-text / surface | 5.92 | 8.19 | 4.5 |
| error / surface (text) | 6.54 | 5.60 | 4.5 |
| success / surface | 5.33 | 6.62 | 4.5 |
| warning / surface | 5.92 | 6.40 | 4.5 |
| info / surface | 5.57 | 6.59 | 4.5 |
| on-primary / error, success, warning, info (contained status) | 6.54, 5.33, 5.92, 5.57 | 6.33, 7.48, 7.23, 7.45 | 4.5 |
| error / 13% error mix on surface (danger hover) | 5.28 | 4.57 | 4.5 |
| background / text (snackbar) | 13.27 | 15.18 | 4.5 |
| border-strong / surface (input, switch track) | 3.59 | 3.91 | 3 |
| border-strong / background | 3.39 | 4.42 | 3 |
| border-strong / sunken (switch thumb off) | 3.10 | 4.24 | 3 |
| primary / surface-sunken | 6.75 | 7.77 | 3 |
| focus ring primary / surface, background | 7.80, 7.36 | 7.17, 8.10 | 3 |
Disabled controls (opacity .55) are exempt (SC 1.4.3 inactive components). Card borders `--color-border` are decorative. Narrowest margins: dark `primary / primary-tint` 4.75, dark danger hover 4.57, light switch thumb 3.10; a future token change must re-run the test.

## 9. Deviations and open points
- `BottomNavigation` label 11px in `style.css` becomes caption 12px (the scale has no 11). Labels are short in EN; check AR width in task 355's visual test.
- Selected combobox option weight is 700 in `style.css`; the theme uses 600 (the only bold weight in the standard).
- Headings and hero keep token line-heights in Arabic (parity). If Arabic diacritics clip in a heading, raise to 1.7 for `ar` in `buildTheme`; owner decision.
- `secondary` palette is a stand-in for MUI internals; components must not use `color="secondary"`.
- MUI 9 `colorSchemeSelector` string form and `stylis-plugin-rtl` compatibility with Emotion 11.14 are unverified here (no code allowed in this task); task 355 starts with a 30-line spike and reports.
- No token value changes. If the owner wants a pressed state beyond hover colour, that is a token addition.

## Approval
Approved 2026-12-06 (see top).
