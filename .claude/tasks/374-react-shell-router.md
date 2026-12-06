# 374 — App shell, hash router and navigation

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 342, 373
- **Can run in parallel with:** none

## Goal
Port the shell: hash routes, sidebar on desktop / bottom tabs on mobile, top bar tools (language, theme), Review badge, flag-gated Check-in item, placeholder for routes not yet migrated.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- web/app.js (NAV, TABS, SCREENS, parseHash, tools, wordmark)
- web/style.css (shell layout to match)

## Acceptance criteria
- [ ] Hash routing with the same route names and `?params` as today; each page is code-split (lazy).
- [ ] Navigation uses MUI components and the shared ones; one `<h1>` per page; focus not hidden by sticky bars.
- [ ] Review badge count is its own query key; Check-in nav appears only when `isOn('checkin')`.
- [ ] Every route already lazy-imports `src/pages/<route>/index.tsx`; this task creates each as a placeholder, so screen tasks replace only their own page file and never edit the router.
- [ ] Routes not yet migrated render a "Not migrated yet" `StateEmpty` with a link to the old dashboard.
- [ ] Language and theme toggles update the store, `<html lang/dir>` and theme without a reload and without refetching data.
- [ ] Every new file follows `_react-migration-rules.md`: no logic in components, no `any` or silencing `as`, MUI controls, Tailwind only for layout, strings in EN and AR.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build`
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Screen content.
- The cash FAB dialog (387 adds it).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
