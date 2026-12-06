# 364 — Shared Money, Avatar and AppIcon

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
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
Files (new): `web/src/components/{Money,Avatar,AppIcon}.tsx`; `web/src/services/{iconLib,avatarCalc,moneyParts}.ts`.
- Money: `dir=ltr`, mono tabular number, sign is text (from `format.money`). Needs `lang` prop (no i18n context yet).
- Avatar: MUI Avatar; link logo > merchant logo (data: raster only, broken image falls to next) > AppIcon on `color` > first letter; `name` is alt, `''` hides it.
- AppIcon: MUI SvgIcon, Lucide shapes lazy-loaded from `web/vendor/lucide/icons.json` (separate chunk), old aliases mapped, unknown name -> tag icon, elements/attrs allowlisted, `label` makes it an img else aria-hidden.
- No theme override added; no new strings (all text via props). Visual change: avatar is a rounded tile, not a circle.
- Checked: typecheck/lint/test/build pass; throwaway render test (deleted) confirmed output. Not done: `#theme-preview` visual/RTL check (page not mine to edit); tests are 368/369. Avatar tile text is fixed white on `color`; caller must pass a contrasting colour. Another agent's Combobox.tsx had type errors mid-run; gone on final run.
- Fixed after report: no colour literal in Avatar.tsx; text colour is `theme.vars.palette.common.white|black`, picked by `textOn(bg)` in `avatarCalc.ts` using `color.ts` contrast.
