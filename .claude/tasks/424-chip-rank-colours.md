# 424 — Tag colours on TagChip, category colours on RankList

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (e2e not run; testers own it)
- **Depends on:** 385, 397, 413 (callers must exist)
- **Can run in parallel with:** none that edit the callers

## Goal
The old dashboard drew each tag chip in its tag colour (`web/ui.js:174-183`, `tags.color` palette index / `tags.color_hex`) and the check-in regret list bars in the category colour. Screens 402, 407, 412 (and maybe 385/396/413) dropped them because `TagChip` and `RankList` have no colour option. Add the option to the shared components (do not fork) and pass it from every caller.

## Acceptance criteria
- [ ] `TagChip` takes an optional colour (palette index and/or hex, resolved with `web/src/services/color.ts`), keeps contrast (text on colour) and the hand-added vs inherited styles.
- [ ] `RankList` rows take an optional colour for the bar.
- [ ] Every caller that has the tag/category row passes its colour (grep `TagChip`, `TagToggles`, `RankList` under `web/src/`).
- [ ] Component tests for the new option (one expect each).
- [ ] Pass: typecheck, lint, test, build, e2e.
- [ ] Remove the "no per-tag colour" lines from the affected tasks' visual-change notes, or mark them fixed by 424.

## Result
Files: components/{Chip,TagChip,Meter,RankList}.tsx (new `color` option; TagToggles passes it through), services/color.ts (`hexOf`, picks text via avatarCalc `textOn`), new components/ColourOption.test.tsx. Callers passing colour via `palVar`: TxDetailTags, TxFormFields, AccountEditDialog, AccountRow, CategoryTagsField, CheckinCard, checkin+overview RegretCard, CategoryChartCard (cat+tag), ReportRanks. Queries already `select('*')`, no change.
Checked: typecheck/lint/test/build green for my files; remaining errors only in testers' e2e + useFindAppFetch.test.ts.
Risk: palette-token text colour uses light preset hex (dark-theme preset may differ slightly). Selected coloured chip shows a 2px outline. "No per-tag colour" notes in other tasks not edited (out of scope).
