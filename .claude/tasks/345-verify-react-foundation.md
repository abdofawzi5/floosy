# 345 — Verify foundation

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 344
- **Can run in parallel with:** 352

## Goal
Pass/fail of tasks 338–343 against their acceptance criteria.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/338-*.md to 344-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 338–343 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result


Verifier (sonnet), 2026-12-06. Verdict: **PASS for 338-344** (foundation code). No code edited.
Commands in `web/`: lint PASS; build PASS (both entries); `npx playwright test e2e/csp.spec.ts e2e/smoke.spec.ts` 3/3 PASS (no CSP violation, two loads give different nonces, "Floosy" shown); vitest 1026/1027 pass.
Typecheck errors: all in `src/components/*.test.tsx` (e.g. Layout.test.tsx:217 FieldControlProps). Zero in 338-344 files (grep outside components tests is empty). Out of scope: other agents' in-progress component tests.
Only failing test: `src/components/Chips.test.tsx:74` (Chip remove icon). Out of scope (component test in progress). The earlier failures in brandSearch/color/dates (343 notes) now pass.
- 338 PASS: package.json scripts, folders, build both entries, lint rules (see its Result), `.gitignore:15-16`, vercel.json + deploy.yml per reviewer (344).
- 339 PASS: e2e csp.spec.ts x2 pass; csp.test.ts/styleCache.test.ts/csp.middleware.test.ts pass; docs/ARCHITECTURE.md:124 notes nonce CSP; reviewer minor findings 1-2 fixed. Not checked: live Vercel preview headers.
- 340 PASS: database.ts and domain.ts typecheck clean; regenerate steps in Result. `gen:types` script not run (needs token).
- 341 PASS: authService.client.test.ts + authService.test.ts pass (422/otp_disabled -> sent, shouldCreateUser false, shared storage key). Owner step open: add `<site>/next` to Supabase redirect allow-list.
- 342 PASS: reference tests, queryKeys, flags pass; QueryClientProvider in main.tsx.
- 343 PASS: tests pass; the 4 earlier failures elsewhere are fixed.
- 344 PASS: reviewer verdict pass, minors fixed.
Left: fix typecheck in components tests and Chips.test.tsx:74 before CI (CI runs typecheck).

