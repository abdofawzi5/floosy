# 189 — Review: load-error fix (187) and smoke test (188)

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (review of a normal diff)
- **Status:** done
- **Depends on:** 187, 188
- **Can run in parallel with:** none

## Goal
Read-only review of the 187 fix and the 188 test.

## Context (read only these)
- Diffs of 187 and 188 (`git diff`), the two task files
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Findings listed by severity (critical/major/minor) in Result with file:line.
- [ ] Confirms root cause is fixed at the source, not hidden (no broadened catch, no swallowed error).
- [ ] Confirms no real bank data in tests and Rendering rule (no `innerHTML` for data) kept.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
**Review (189): Approved. No critical or major findings.**
- Root cause fixed at source: combobox.js:52-55 `searchable && h(...)` gave `false`; now `? h(...) : null`. No catch broadened, nothing swallowed. Other `searchable &&` at :70 only feeds h() children (drops false), fine. Uses of search/clear (`?.`, `if (clear)`, `[trigger, search]` with `if (f)`) all safe with null.
- No `innerHTML` in diff or new tests. Test data made up (Shop X, Card, Food); no real SMS/amounts/cards.
- `node --test web/tests/`: 45 pass, 0 fail.
- Minor 1: web/tests/screens-smoke.test.mjs:12-62 duplicates the DOM stub in combobox-render.test.mjs:9-24 (two stubs to maintain). Acceptable now; share one helper if a third test needs it.
- Minor 2: screens-smoke.test.mjs:76 fixed `setTimeout 50` wait can flake on slow CI; fine locally.
- Minor 3: screens-smoke.test.mjs:81 `ignored()` only handles `dir/` and `*.ext` patterns; fails silently-open for other .vercelignore syntax. Fine for current file.
- Minor 4: smoke test relies on screens showing `.notice` on error; a screen that swallows errors without it would pass.
- Not run: stash-revert to re-prove the tests fail on old code (read-only role); relied on 187 Result.
