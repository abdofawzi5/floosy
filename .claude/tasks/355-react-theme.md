# 355 — Build the MUI theme, RTL cache and Tailwind config from the approved design

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (needs verify)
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
**Files:** `web/src/theme/{tokens.ts,createAppTheme.ts,index.ts,augment.d.ts,theme.test.ts,tokens.test.ts}`, `web/src/pages/themePreview/{ThemePreview.tsx,useThemePreview.ts}`, `web/src/i18n/themePreview.ts`, `web/src/services/styleCache.ts` (+test, new `direction` arg), `web/src/main.tsx`, `web/src/index.css` (fonts + Tailwind `@theme inline`), `web/vite.config.ts` (vitest `css.include` so `tokens.css?raw` is not blanked). Deps added: `stylis`, `stylis-plugin-rtl` (deps), `@types/stylis` (dev).
**Spike findings:** (1) MUI 9.6 `cssVariables: { colorSchemeSelector: '[data-theme="%s"]' }` works (string with `%s` is replaced in `getColorSchemeSelector`); needs `CssThemeVariables { enabled: true }` augmentation to type `colorSchemes`/`vars`. (2) `stylis-plugin-rtl` 2.1.1 loads with Emotion 11.14 but does NOT flip rules inside our `@layer mui{}` wrapper (it only handles top-level/@media/rule parents); `styleCache.ts` wraps it (`rtlInsideLayer`) and a test proves `margin-left` becomes `margin-right`. (3) Vitest blanks CSS imports, hence `css.include`.
**Checked:** typecheck/lint/test (699 pass)/build pass; `e2e/csp.spec.ts` 2/2 pass; dev `#theme-preview` loads, toggling AR sets `dir=rtl`, no console errors.
**Not done / deviations:** `MuiSwitch`, `MuiBottomNavigation`, `MuiSelect` menu details, `MuiFormLabel` helper text, Snackbar mobile offset/role are not overridden yet (default MUI look; they belong with their shared components 356+). KPI line-height uses H3's (no KPI token). Preview is dev-only; the production App is not yet wrapped in `ThemeProvider` (App wiring is for the shell task). Contrast pairs (design section 8) not recomputed in a test; drift test covers token existence and palette equality. Visual changes vs old look: none intended. Not eyeballed visually by the owner.
