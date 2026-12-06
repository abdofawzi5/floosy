# 415 — Review Settings

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (review ran; majors fixed in 424 and follow-up fixes)
- **Depends on:** 414
- **Can run in parallel with:** 383, 389, 394, 399, 404, 409

## Goal
Review tasks 411–414.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/411-*.md to 414-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 411–414 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Review findings (reviewer, 411-414, 424)
Critical: none.
Major
1. web/src/components/Chip.tsx:41-44 + services/color.ts:11-14: text colour for `var(--pal-N)` is picked from the LIGHT preset hex, but the fill is the dark-theme preset in dark mode. Light-preset says "white" for #a87200/#2f7d1f/#6250d6, while dark fills #c98500/#0ca30c/#9085e9 are only ~3:1 with white (fail 4.5:1). Fix: choose text per theme (read theme mode, use PRESETS.dark when dark) or compute via CSS (`color-mix`/ contrast-color); add a contrast test over both preset arrays.
2. web/src/features/settings/categories/CategoriesPanel.tsx:50: linked tag chips are plain `<Chip>`; old screen used tagChip(g) (coloured). 424 added colour for exactly this. Fix: pass `color={palVar(g.color, g.color_hex)}` (or use TagChip) so per-tag colour is not dropped.
Minor
3. CategoriesPanel.tsx:38 Add button has no minHeight 44 (TagsPanel.tsx has it); same for FeaturesPanel retry button.
4. CategoriesPanel.tsx:59 switch label is just the category name; Tags uses "Enabled · name". Use the same pattern for screen readers.
5. Chip.tsx:46: `selected` coloured chip shows only a 2px outline; contrast of outline vs fill not checked (outline uses currentColor = text colour: ok on light, check dark).
6. useCategoryMutations.ts:13 TOGGLE refreshes only ref.categories; overview budget cards for a disabled category may stay stale (overview.all not invalidated). Verify and add if overview reads categories separately.
7. Not visually checked at 375/1280, AR, dark (all four tasks say so). Do before verify.
Checked OK: flag keys == valid_features (+023 unusual_spend); flagPatch keeps usd_view->EGP reset; writes only use granted columns/tables (settings, fx_rates, tags, tag_ranges, categories, category_tags); invalidation lists minimal and tested; tabs registry glob; DateRange `optional` default false; no dropped feature found vs old settings*.js apart from #2.

### Fixes (executor)
- Major 1 + 383 major 2: `hexOf(c, mode)` and new `textOnFill(fill, mode)` (avatarCalc); Chip and Avatar use `t.palette.mode` (theme built from the ui store). Test: all 20 preset entries reach 4.5:1 (test.each in avatarCalc.test.ts) + Avatar dark-token test. Meter/RankList/TagChip use Chip or never picked text from tokens.
- Major 2: CategoriesPanel tag chips get `color={palVar(...)}`.
- Minors: 44px Add + Features retry; switch label "Enabled · name" (EN+AR); category toggle now also invalidates `overview.all` (save already did; budgets show there), key test updated.
- Checks: typecheck, lint, settings e2e pass; vitest has 3 failures in other agents' files (txDetailCalc, checkin hooks, merchants mutationInvalidation).
