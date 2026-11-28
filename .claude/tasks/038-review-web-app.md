# 038 — Security and code review of the web app

- **Role:** reviewer
- **Complexity:** complex   → model: opus (auth, untrusted SMS rendering, owner writes)
- **Status:** todo
- **Depends on:** 024–037
- **Can run in parallel with:** 039
- **Supersedes:** 012-review-web-app

## Goal
Read-only review of everything under `web/` against `code-quality` and the security checklist.

## Context (read only these)
- `web/` (all files except `web/vendor/` and `web/fonts/`)
- Tasks 015, 016, 017 → grants and policies (what the app may write)
- `docs/design/dashboard/DESIGN.md` → Accessibility

## Acceptance criteria
- [ ] Findings in Result as critical / major / minor with file:line; critical ones are sent back to the owning task (024–036).
- [ ] Checked explicitly: no `innerHTML`/`insertAdjacentHTML`/`document.write` with data; no service-role key or token; CSP has no `unsafe-inline`/`unsafe-eval` and no third-party origin except the Supabase project; filter values never string-built into PostgREST expressions; every write uses only the columns granted in 003–006, and manual inserts pin `source/kind/currency/bank`; no delete call on categories, tags, settings or fx_rates; errors shown, not swallowed; no real data in the repo (scan of `git diff`).
- [ ] Ponytail check: no unused code or speculative options; shared helpers reused rather than copied.

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done. -->

- [ ] 030: chart-category-calc ranked() drops categories with net spend <= 0, so bars can differ from the hero when refunds exceed charges. Decide: accept or note it on the card.

- [ ] One-component rule (CLAUDE.md, 2026-11-29): list any UI control built more than once in web/ (own select/dialog/chip/picker markup in a screen) and plan the swap to the shared component.
