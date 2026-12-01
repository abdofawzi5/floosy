# 292 — Verify: Find app

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 291 (no open critical findings)
- **Can run in parallel with:** none

## Goal
Mark each acceptance criterion of 286-290 pass or fail, and confirm the review findings are closed.

## Acceptance criteria
- [x] Each criterion in 286, 287, 288, 289 and 290 is marked pass or fail, with evidence (file:line or test name).
- [x] `node --test web/tests/` passes.
- [x] The Result states the owner setup: create a Brandfetch account, copy the Brand Search client ID into `BRANDFETCH_CLIENT_ID` in `web/config.js`, then commit and deploy.

## Result
PASS (verified by code read + tests; not browser-tested).
- 286 pass: DESIGN.md + prototype.html exist, CSP meta, external script only, no inline style, no network; states, EN/AR privacy text, RTL, a11y, approval line (2026-12-02) present.
- 287 pass: config.js L4 empty ID + comment; brand-search.js `searchQuery` L7, `findBrands` L14, DOMAIN L4 (imported by dialog); 429 rate, non-OK/throw network, abort/Timeout timeout, empty none, empty ID off; max 8, dedupe, icon ignored; index.html L6 connect-src adds only api.brandfetch.io; ARCHITECTURE.md L120 + L132.
- 288 pass: button only if ID set (dialog findBtn); search() uses searchQuery, empty shows e_find; all states built; pick fills Name+website and paint via input event; no innerHTML; `run` counter + disabled button guard races; EN/AR strings; shared components only. Not browser-tested.
- 289 pass: review-missing.js L99 uses linkLogo; case G/D fall back to letter.
- 290 pass: brand-search.test.mjs 8 tests cover searchQuery, findBrands, dialog (no ID, no fetch on open, pick fills).
- Tests: `node --test web/tests/` 292 pass, 0 fail. `python3 -I -m unittest discover mac-sync/tests` OK.
- Name error placement (after button/hint/panel, DESIGN.md L29 says under Name): no acceptance criterion in 286-290 names its position, so no criterion fails. It is a design deviation (error still role=alert, linked via aria-describedby, Name gets focus). Low-risk follow-up: owner may accept or ask for the error to render directly under the input.
- NOT verified: real Brandfetch call (client ID empty); attribution terms (design open question, default no credit); live browser/RTL render.
- Owner setup: create a Brandfetch account, copy the Brand Search client ID into `BRANDFETCH_CLIENT_ID` in `web/config.js`, then commit and deploy.
