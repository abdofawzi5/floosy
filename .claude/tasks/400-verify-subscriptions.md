# 400 — Verify Subscriptions

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 399
- **Can run in parallel with:** 384, 390, 395, 405, 410, 416

## Goal
Pass/fail of tasks 396–398.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/396-*.md to 399-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 396–398 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
PASS (396, 397, 398). Read-only; no code edited.
Commands: vitest `src/features/subscriptions src/services/sub*` 13 files/150 pass; full `npm run test` 119 files/1476 pass; `npm run typecheck`, `npm run lint`, `npm run build` clean; `npx playwright test e2e/subscriptions*` 18/18 pass (first run had 1 ERR_CONNECTION_REFUSED-type failure and vite build-lock, rerun green).
396: per-card keys PASS (usePayCard/useSoonCard/useListCard in hooks.ts, cardHooks.test.tsx; fix of review major 2); dialog slots PASS (dialogs.tsx, e2e charges/merchant open tests); keys from queryKeys, no mutations in 396 PASS; shared components PASS (IconActionButton, ChargesButton); states PASS (SubCardFrame); rules PASS (grep: no `: any`, no time waits); typecheck/lint/test/build PASS; Result updated. Visual parity 375/1280, EN/AR, light/dark: not verifiable here, manager checks in browser.
397: Find app PASS (brandSearch.ts searchQuery(name) only, useFindAppFetch.test.ts, button hidden while BRANDFETCH_CLIENT_ID '' in config.ts:5); amended link_source AC PASS (no subscription_link_source in link dialog; transactions column); invalidation PASS (linkHooks.ts:8 LINK_KEYS one exported array, linkHooks.test.ts); other code/rules/checks PASS; visual parity not verifiable here, manager checks in browser.
398: AAA + one expect enforced by lint (clean); no waits (grep clean); made-up fixtures; Playwright link-category edit updates row without reload, tags/categories not refetched (subscriptions-link.spec.ts) PASS; Find-app-fills-domain PASS at RTL level (SubLinkDialog.test.tsx, mocked fetch + client ID mock), not in Playwright (client ID empty) - accepted; full checks PASS.
Review 399: 0 critical; majors 1-3 fixed, major 4 closed by tester follow-up. Remaining minors disclosed (client ID empty, dropped chip icon/dot, charges(linkId) naming).
Not run: `npm run e2e` full suite (only subscriptions*).
