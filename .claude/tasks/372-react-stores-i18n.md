# 372 — UI stores, i18n and theme/direction provider

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 355
- **Can run in parallel with:** 356–367

## Goal
Zustand UI store (language, theme, selected month, open dialog), EN/AR i18n with `lang`/`dir` on `<html>`, and the provider that picks the theme and RTL cache.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/i18n.js, web/prefs.js (localStorage keys to keep)
- web/app.js (title, tools)

## Acceptance criteria
- [ ] `src/stores/uiStore.ts`: `lang`, `theme` (light/dark/system), `month`, `dialog` with typed setters; `lang` and `theme` persist under the same localStorage keys as `web/prefs.js`, so the choice carries over at cutover.
- [ ] No server data in the store.
- [ ] `src/i18n/`: `useT(table)` with typed keys; a missing key in EN or AR fails `typecheck`; `<html lang>` and `<html dir>` follow the language; `document.title` follows the route as today.
- [ ] `AppProviders.tsx` wires QueryClientProvider, theme from `createAppTheme(mode, dir)`, RTL cache and CssBaseline.
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Login and shell layout (373, 374).

## Result
Files (web/src): stores/uiStore.ts, services/uiPrefs.ts (pure prefs/direction/title logic), i18n/useT.ts (`defineStrings` makes a missing EN/AR key a type error; `useT`), i18n/useDocumentTitle.ts (html lang/dir + title), theme/useAppTheme.ts, AppProviders.tsx, main.tsx (uses AppProviders; #theme-preview untouched), test-setup.ts (matchMedia stub), App.test.tsx, plus tests for prefs, store, useT.
Checked: own tests + eslint on own files pass. Full typecheck/test/build: build passes; typecheck fails only in src/components/Combobox.tsx and test fails only in theme.test.ts (colour literal in components/Avatar.tsx), both from parallel component tasks, not mine. e2e not run.
Left: pages call useDocumentTitle(label) once routes exist (374).
