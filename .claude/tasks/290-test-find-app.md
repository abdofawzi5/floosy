# 290 — Test: Find app (search module and dialog)

- **Role:** tester
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 287, 288, 289
- **Can run in parallel with:** none
- **Files:** `web/tests/brand-search.test.mjs` (new). Add to an existing dialog test file only if the dialog smoke check needs it.

## Goal
Cover the pure functions and error mapping of `web/brand-search.js`, and smoke-check the dialog wiring, with no real network.

## Context (read only these)
- `web/brand-search.js`, `web/dialogs/subscription-link.js`, existing `web/tests/*.test.mjs` for the stubbing style

## Acceptance criteria
- [ ] `searchQuery`: trailing digit tokens are stripped; a name made only of digit tokens falls back to the trimmed text; empty input gives `''`; Arabic text is kept; the result is capped at 80 characters.
- [ ] `findBrands` with a stubbed `globalThis.fetch`:
  - OK with results: domains validated, duplicates dropped, at most 8 rows, `icon` dropped.
  - Empty array gives `none`. 429 gives `rate`. 500 gives `network`. A thrown error gives `network`. An abort gives `timeout`.
  - An empty client ID gives `off`, and fetch is never called.
  - The URL is encoded and credentials are omitted.
- [ ] Dialog, if the existing test harness can render it (otherwise note why it was skipped): with an empty client ID no Find app button is rendered; opening the dialog never calls fetch; picking a stubbed result fills Name and website.
- [ ] Only made-up names and domains are used. No real SMS data.
- [ ] `node --test web/tests/` passes.

## Out of scope
- Live calls to Brandfetch.

## Result
Added `web/tests/brand-search.test.mjs` (8 tests, all pass). Full `node --test web/tests/`: 292 tests, 292 pass, 0 fail.
- `searchQuery`: trailing digit tokens, digit-only fallback, empty/null, Arabic kept, 80 cap.
- `findBrands` (stubbed `fetch`): off (no fetch), empty query, validate/dedupe/cap 8/icon dropped, encoded URL and `credentials: 'omit'`, none/rate(429)/network(500, throw, bad JSON)/timeout(AbortError, TimeoutError).
- Dialog (real harness): no client ID gives no Find app button and no fetch on open; with an ID, open and typing never fetch, Find then pick fills Name and website; empty name shows hint, no fetch.
- Technique: `config.js` has a const empty ID, so a `module.registerHooks` hook serves a `?on` copy of config/brand-search/dialog with a test ID. No production file changed.
- Bugs found: none.
