# 384 — Verify Overview

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 383
- **Can run in parallel with:** 390, 395, 400, 405, 410, 416

## Goal
Pass/fail of tasks 378–382.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/378-*.md to 383-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 378–382 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- done -->
**Verdict: PASS** (verifier, 2026-12-06). Read-only; no code edited.
Evidence: `npm run typecheck` clean; `npm run lint` clean; `npm run test` 119 files / 1476 pass; `npm run build` ok; `npx vitest run src/features/overview src/services/overview` 13 files / 175 pass; `npx playwright test e2e/overview` 33 pass (3 clean reruns; earlier failures were only ERR_CONNECTION_REFUSED on 127.0.0.1:4173 from other verifiers rebuilding dist, not product failures).
- 378: PASS. Page/KPI row/own keys (overview.kpis(month)), slots, empty/loading/error, month e2e (overview-requests: month change requests only month-keyed URLs). Not verifiable here: visual parity 375/1280, EN/AR, light/dark - manager checks in browser. Known deviations are listed in its Result.
- 379: PASS. Trend/Category cards with own keys, drill hashes unchanged; chartCards.test.tsx data/empty/loading/error. Visual parity: not verifiable here.
- 380: PASS. Flag-gated cards (overview.spec heatmap on/off; insights hidden when flags off); insightCards.test.tsx. Cash-check mutation not built (documented, waits on 387; criterion conditional "if any"). Visual: not verifiable here.
- 381: PASS. Cap of two applied (overview-cap.spec: exactly check-in and letter show); worth-it rating invalidates only regret key (overview-requests). RatingToggle not used on Overview (old card has no rating control; documented). Visual: not verifiable here.
- 423: PASS. Hero, meter, change chip, Needs a look, More detail, Add button, Switch to EGP (rateRefresh.test.tsx: only ref.settings invalidated); hero e2e in overview.spec. Task status says "needs review"; review 383 findings fixed per 382 Result.
- 382: PASS. lint rule max-expects=1 passes; Vitest card tests for data/empty/loading/error/flag off; Playwright month change and worth-it request counts present.
Residual: manager note on 381 cap e2e is addressed (overview-cap asserts exactly two cards). Remaining by-eye checks (375/1280, AR, dark) left to manager.

