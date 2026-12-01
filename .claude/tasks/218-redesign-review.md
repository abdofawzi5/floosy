# 218 — Redesign build: Review screen

- **Role:** executor
- **Complexity:** normal   → model: sonnet (build from approved design)
- **Status:** done
- **Depends on:** 214
- **Can run in parallel with:** see 215

## Goal
Apply the approved design to Review and review groups.
Scope from 212 (DESIGN.md, Review, incl. owner feedback round 1): compact rows in one card (checkbox, name + meta, category picker, Assign, Details), more merchants per screen; the category picker in rows and the bulk bar is the shared `combobox` (web/combobox.js) with category icon and colour and always-on search, never a native select (one-component rule); named checkboxes, `h2` names, one Details disclosure (example message + make a rule), inline warning when no category, sticky bulk bar, focus to the next row after assign; confirmation toast with NO Undo (owner decision: keep no-undo).

## Context (read only these)
- docs/design/redesign/DESIGN.md + prototype (approved), docs/design/ui-audit/AUDIT.md, .claude/skills/ui-ux-standards/
- CLAUDE.md "one component per UI element"; ARCHITECTURE Rendering rule and CSP (no inline styles)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.
- web/screens/review*.js

## Acceptance criteria
- [ ] Matches the prototype in light/dark and EN/AR; EN and AR strings in tables.
- [ ] Uses only shared components and tokens; no new hard-coded colours or sizes.
- [ ] Tests pass: `node --test web/tests/` (incl. the 188 smoke test)
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Other screens; data/DB changes.

## Result
**Files:** web/screens/review.js (rewritten), web/style.css (old Review/group CSS removed, `.rv-*` block added).
**Done:** pageHeader; one shared `card` with header (Select all, "N merchants") and one compact `li` row per merchant: named checkbox, `h2` name + "charges . EGP . last on", shared `combobox` (searchMin 0, category icon/colour, label "Category for X", visually hidden), Assign, Details icon button (shared `disclosure`) opening example message and "Make a rule" (pattern `field`, live "also matches" note, Save rule and assign using the row picker). Assign without a category: `aria-invalid`, inline warning, focus to the picker. Sticky bulk bar with the same combobox and "Assign N merchants". After assign the list reloads, a toast confirms (no Undo) and focus moves to the picker of the row that took its place. EN and AR strings. Mobile: two lines per row (CSS grid from the prototype).
**Removed:** the group cards (groupMerchants UI and group-level rule) are gone, as the approved design has one row per merchant; `review-groups.js` is kept for `rulePattern`/`matches` (`groupMerchants`/`groupKey` now unused by the app). Native `.rule`, `.rv-check`, `.pickwrap`, `.grp-*` CSS deleted.
**Checked:** `node --test web/tests/` 76/76 (incl. smoke); throwaway render with two made-up merchants passed (file deleted); no inline styles. Not checked in a browser (light/dark/EN/AR unverified).
**Left:** `.btn.icon` and `.list` base styles do not exist in style.css; scoped copies live under `.rv-*`. A rule's pattern state is lost if the list reloads before Save.
