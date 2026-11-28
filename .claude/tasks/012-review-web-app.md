# 012 — Security + code review of the web app

- **Role:** reviewer
- **Complexity:** complex   → model: opus (auth, untrusted SMS rendering)
- **Status:** superseded by 038 (2026-11-28; planned against the old design 004, re-planned against the approved 013/014 design)
- **Depends on:** 006, 007, 008, 009, 010, 011
- **Can run in parallel with:** none

## Goal
Read-only review of everything under `web/` against `code-quality` and the security checklist.

## Acceptance criteria
- [ ] Findings in Result as critical / major / minor with file:line; critical ones sent back to the owning task (006–011).
- [ ] Explicitly checked: no `innerHTML`/`insertAdjacentHTML`/`document.write` with data; no service-role key or token anywhere; CSP has no `unsafe-inline`/`unsafe-eval`; filter values never string-built into PostgREST expressions; writes only touch the columns granted in 003; errors shown, not swallowed; no real data in repo (`git diff` scan).
- [ ] Ponytail check: no unused code, no speculative options.

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done. -->
