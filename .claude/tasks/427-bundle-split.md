# 427 — Split the oversized bundles

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 421 (follow-up)
- **Can run in parallel with:** 425, 426

## Goal
Pages are already lazy (`features/shell/pages.ts`). The build still warns: `assets/icons-*.js` is 806 kB (the full icon list) and `assets/index-*.js` is 1.07 MB (React, MUI, Supabase, app shell). Make first load smaller and the warning go away.

## Context (read only these)
- web/vite.config.ts, web/package.json
- web/src/components/AppIcon*, IconPicker*, services/iconLib* (find how vendor/lucide icons.json is loaded)
- web/middleware.ts + web/src/services/csp.ts (CSP: script-src 'self'; chunks must stay same-origin files)

## Acceptance criteria
- [ ] The full icon list loads only when a screen needs it (e.g. the icon picker), not on first load; icons shown on normal screens still render (a small set, or loaded on demand with a placeholder that keeps layout).
- [ ] Vendor code is split into stable chunks (e.g. react, mui, supabase) via the Vite/Rolldown option the installed Vite version supports (check its docs/source, don't guess).
- [ ] `npm run build` prints no "larger than 500 kB" warning, without just raising `chunkSizeWarningLimit`.
- [ ] No CSP change needed; no inline scripts.
- [ ] Pass: typecheck, lint, test, build in web/. Result lists chunk sizes before/after.
- [ ] Task file Status/Result updated; one WORKLOG entry.

## Result
- web/src/services/iconLib.ts: icon library now a hashed same-origin asset (`icons.json?url`) fetched on demand, not a JS chunk. Still lazy; AppIcon renders an empty same-size svg until loaded.
- web/vite.config.ts: `build.rolldownOptions.output.codeSplitting.groups` (Vite 8.4.1 / Rolldown 1.3.4): react, mui, supabase chunks.
- web/src/test-setup.ts: fetch stub serves icons.json from disk.
- Before: icons js 806 kB, index js 1,072 kB. After: icons.json asset 867 kB (not JS, no warning), index 164 kB, react 218 kB, supabase 219 kB, mui 391 kB. No size warning, no CSP change.
- Checked: typecheck, lint, test (1488), build pass. e2e not run.

### Review
- MAJOR web/src/features/shell/Shell.tsx:47,64 + web/src/components/AppIcon.tsx:16: every AppIcon calls loadIconLib() on mount, so nav/shell icons fetch the full icons.json (867 kB) on first load. Criterion 1 NOT met (only moved from JS chunk to asset, same download). Fix: static map name->shapes for the ~21 icon names used in code (keep in iconLib.ts), AppIcon uses it synchronously; call loadIconLib() only in IconPicker and for user-chosen names (category icons) missing from the static map.
- OK: SvgIcon keeps size while loading (no shift). rolldownOptions.output.codeSplitting.groups is real (Vite 8.4.1, rolldown typings contain it). test-setup fetch stub sound (matches icons.json, falls back to real fetch); minor: reads 867 kB from disk per call, cached by pending.
- Minor: AppIcon swallows load failure silently (icons stay blank).

### Fix after review (MAJOR: AppIcon fetched icons.json on every load)
- web/src/services/builtinIcons.ts: shapes for the ~33 literal icon names (nav, buttons, chips), copied from icons.json. `alert-triangle`, `triangle-alert`, `review` are not Lucide names; they map to the tag shape, as they rendered before (note: warning chips show a tag, likely a separate bug).
- web/src/components/AppIcon.tsx: built-in names draw synchronously, no fetch; other names (user category/tag icons) load the full library; on load failure it shows the fallback tag icon, same size. IconPicker still loads the full list.
- Test web/src/components/AppIcon.test.tsx: built-in icon does not call fetch.
- Proof: preview on :4199 (killed after), Playwright on the login screen: 0 icons requests, 3 svgs drawn. Signed-in shell not checkable (needs auth); its nav/button icons are all in the built-in map.
- Checks: typecheck, lint, test (1489), build pass. No size warning.
- Icon map fix: `alert-triangle` and `triangle-alert` now use the `triangle-exclamation-point` shapes; `review` (used as an AppIcon name in overview/NeedsCard.tsx) uses the `inbox` shapes. Typecheck, lint, test (1489) and build pass.

### Verifier
- PASS 2026-12-06: typecheck, lint, test, build (no 500 kB warning), e2e 199 pass. 427: icons.json requests on signed-in #overview and #transactions = 0.
