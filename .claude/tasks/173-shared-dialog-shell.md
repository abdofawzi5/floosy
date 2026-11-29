# 173 — One shared dialog shell, field and error banner (review 038 major)

- **Role:** executor
- **Complexity:** complex   → model: opus (cross-module refactor)
- **Status:** todo
- **Depends on:** 038
- **Can run in parallel with:** none (touches many web files)

## Goal
CLAUDE.md first code rule: one component per UI element. The dialog header/shell is built 7 times, the field helper 3 times, the error banner about 10 times (038 Result has file:line). Move `shell`/`field` from `web/screens/settings-common.js` into `web/ui.js` with one `errorBanner`, and switch every caller. Behaviour and look stay the same.

## Acceptance criteria
- [ ] Exactly one dialog shell, one field helper and one error banner, all in `web/ui.js`. Grep shows no other copies.
- [ ] Every caller listed in the 038 Result uses them, and no screen keeps its own copy.
- [ ] No innerHTML, no inline style; h()/ico() only. Existing CSS classes are kept, so nothing changes visually. CSS is append-only if needed, under `/* ---- 173 ---- */`.
- [ ] `node --check` passes on every changed file; `node --test web/tests/` passes; the selfChecks pass.
- [ ] The Result lists the browser click-throughs: every dialog opens, closes, keeps focus, Esc, RTL, dark.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Result
<!-- Filled by the agent when done. -->
