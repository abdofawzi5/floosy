# 300 — Verify: group subscriptions by app

- **Role:** verifier
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** 299
- **Can run in parallel with:** none

## Goal
Check 297-299 criteria; then main session commits and pushes to main.

## Context (read only these)
- .claude/tasks/297-*.md, 298-*.md, 299-*.md

## Acceptance criteria
- [ ] Every checkbox in 298 and 299 passes; `node --test web/tests/` and `python3 -I -m unittest discover mac-sync/tests` green.
- [ ] git diff shows no change under supabase/ or mcp-server/.
- [ ] No second copy of a UI control was added in web/.

## Out of scope
- Fixing; report only.

## Result
- **Verdict: PASS** (code-level criteria proven; one browser check still open, see below).
- Criterion 1 (298 and 299 checkboxes, tests green): PASS. `node --test web/tests/` = 323 pass, 0 fail. `python3 -I -m unittest discover mac-sync/tests` = Ran 41, OK, exit 0. Every 299 item maps to a test in sub-links-calc.test.mjs (Streamflix pair, case/space domains, merchant with several domains, null/empty domain, name rule incl. tie and fallback, logo, sort and no-row-lost, nameOf sort).
- Criterion 2 (no change under supabase/ or mcp-server/): PASS. `git diff --name-only HEAD -- supabase mcp-server` is empty.
- Criterion 3 (no second copy of a UI control): PASS. Group header uses existing `avatar`, `moneyNode`, `card`, `listRow` via `line()`. Only new piece is `groupBlock` in web/ui.js, approved in DESIGN.md. No duplicate markup in web/.
- Note on 298 wording: it says "filter first, then groupByApp". Code groups all rows, then filters the rows inside each group. This is required by the approved choice (header total stays whole-group cost) and the rendered rows are the same. Treat as PASS with a documented wording mismatch; fix the 298 wording if desired.
- Note (minor, no fail): in `groupNode` the local `const meta` shadows the module-level `meta` Map. Harmless, not a criterion.
- Browser checks NOT done (no browser available to verifier). Needed before calling the UI fully verified against docs/design/subscription-groups/prototype.html: (a) header layout, avatar 40px, total lines and "/ month" under; (b) indent and 2px guide line on the start side in LTR and RTL (`?lang=ar`); (c) dark theme (`?theme=dark`); (d) filter "Needs a look": Fitly shows 1 row with header "Showing 1 of 2 links", Streamly and CloudBox hidden; (e) mobile width under 600px (`.sg-h` flex-start); (f) Arabic group names with `<bdi>`; (g) tap targets 44px on link rows.
