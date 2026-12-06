# 374 — App shell, hash router and navigation

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 342, 373
- **Can run in parallel with:** none

## Goal
Port the shell: hash routes, sidebar on desktop / bottom tabs on mobile, top bar tools (language, theme), Review badge, flag-gated Check-in item, placeholder for routes not yet migrated.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/app.js (NAV, TABS, SCREENS, parseHash, tools, wordmark)
- web/style.css (shell layout to match)

## Acceptance criteria
- [x] Hash routing with the same route names and `?params` as today; each page is code-split (lazy).
- [x] Navigation uses MUI components and the shared ones; one `<h1>` per page; focus not hidden by sticky bars.
- [x] Review badge count is its own query key; Check-in nav appears only when `isOn('checkin')`.
- [x] Every route already lazy-imports `src/pages/<route>/index.tsx`; this task creates each as a placeholder, so screen tasks replace only their own page file and never edit the router.
- [x] Routes not yet migrated render a "Not migrated yet" `StateEmpty` with a link to the old dashboard.
- [x] Language and theme toggles update the store, `<html lang/dir>` and theme without a reload and without refetching data.
- [x] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [x] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [x] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Screen content.
- The cash FAB dialog (387 adds it).

## Result
Files (web/src/): `services/routes.ts` (+test: route list, TABS, `parseHash`, `navRoutes`, `oldDashboardHref`), `services/reviewBadge.ts` (+test: badge fetch, same count as old `badgeCount`, card H left out since it never counts), `services/queryKeys.ts` (+ `review.badge`, under `review.all`), `services/referenceData.ts` (exports `unwrap`/`unwrapList`), `i18n/shell.ts`, `features/shell/{Shell.tsx, useShell.ts, useRoute.ts, pages.ts, NotMigrated.tsx, PageBoundary.tsx, Shell.test.tsx}`, `App.tsx` (signed in -> `Shell`), `AppProviders.tsx` + `theme/useAppTheme.ts` (theme fix), `index.css` (scroll-padding so focus clears the sticky bars).
- Placeholder pages (each screen task replaces only its file, default export, props `PageProps`): `pages/overview/index.tsx` (378), `pages/transactions/index.tsx` (385), `pages/review/index.tsx` (391), `pages/subscriptions/index.tsx` (396), `pages/merchants/index.tsx` (401), `pages/accounts/index.tsx` (402), `pages/report/index.tsx` (406), `pages/checkin/index.tsx` (407), `pages/settings/index.tsx` (411). Each is its own lazy chunk (checked in the build output).
- Theme: MUI's CssVarsProvider kept its own mode ('system', in localStorage `mui-mode`) and wrote `data-theme` itself, so the store's choice was ignored. Now `ThemeProvider colorSchemeNode={null} storageManager={null}` and `useAppTheme` sets `<html data-theme>` from the store's resolved mode (checked in MUI 9 `createCssVarsProvider`/`useCurrentColorScheme` source).
- Shell: `useDocumentTitle(label)` per route; sign-out via `useMutation(signOut)` (cache clearing stays on the auth event); `PrefButtons` reused through `PrefToggles` in the sidebar foot and the mobile top bar; Check-in nav only when `isOn(flags,'checkin')`; unknown hash -> `#overview` (replaceState); focus moves to `<main>` on route change; skip link focuses main without touching the hash.
- Visual changes vs old shell: MUI List/ListItemButton sidebar, MUI BottomNavigation tabs (scrolls sideways, no "scroll current tab into view"), MUI AppBar top bar now also holds language/theme, Badge uses primary colour (was accent), Lucide icons (layout-dashboard, inbox, chart-column...). The cash "Add transaction" button/FAB is not here (387 adds it).
- Checked: `npm run typecheck`, `lint`, `test` (62 files, 1092 tests), `build`, `npx playwright test` (13 passed) all green. Not checked: the signed-in shell in a real browser (no e2e with a mocked session yet; task 375).
- Left: `PageBoundary` retry cannot re-fetch a failed lazy chunk (React.lazy caches the rejection), noted as a shortcut in the file. In jsdom the badge count is not part of the link's accessible name; Chromium should include it, worth an e2e check in 375.
- Fixed after 375: Review badge count is now part of the nav link accessible name ("Review, {n} to review", EN/AR in i18n/shell.ts, only when n > 0; `NavItem.name` -> `aria-label` in SideNav and TabBar). e2e badge test asserts the name.
