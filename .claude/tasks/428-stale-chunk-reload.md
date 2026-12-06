# 428 — Reload once when a lazy page chunk is gone after a deploy

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
A tab opened before a deploy 404s on old hashed chunks ("Failed to fetch dynamically imported module"); Try again retried the same file forever. Reload the page once to get the new index.html.

## Context (read only these)
- web/src/features/shell/PageBoundary.tsx
- Vite 8 preload helper (`vite:preloadError`)

## Acceptance criteria
- [x] Chunk-load error in a page triggers one `location.reload()`
- [x] Loop guard: sessionStorage timestamp, no second reload within 10 s; then the existing error state shows
- [x] Logic in `src/services/staleChunkReload.ts` with injected storage/clock/reload; unit tests
- [x] CSP unchanged
- [x] Tests pass: `npm run typecheck && npm run lint && npm run test && npm run build`

## Out of scope
- e2e, CSP, launch.json

## Result
- Added `web/src/services/staleChunkReload.ts` + `.test.ts`; `PageBoundary.componentDidCatch` calls it. Used the boundary instead of `vite:preloadError`: Vite only fires that event for imports with preload deps and rethrows anyway, while the boundary sees every lazy-page failure.
- Checked: typecheck, lint, test, build.
- Main: added the Firefox message to CHUNK_ERROR. Full gate green: 1495 unit, 199 e2e. Live stale-tab check needs a tab loaded on this build plus a later deploy.
