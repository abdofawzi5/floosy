# 383 — Review Overview

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (review ran; majors fixed in 424 and follow-up fixes)
- **Depends on:** 382
- **Can run in parallel with:** 389, 394, 399, 404, 409, 415

## Goal
Review tasks 378–382.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/378-*.md to 382-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 378–382 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

## Review findings (reviewer, 2026-12-06)
No critical. Layers, one-key-per-card invalidation, flags cap, RTL (Fill, iso, bdi, rtl chevron), 44px on overview buttons, no secrets/unsafe HTML: OK.
Major
- web/src/services/color.ts:13-17 + components/Chip.tsx:36: `hexOf` resolves `var(--pal-N)` from the LIGHT preset, but in dark theme the fill is the dark preset (tokens.css:96-105/129-138). Text pick can be wrong, e.g. dark --pal-2 #0ca30c, --pal-5 #c98500, --pal-9 #d95926 with white text < 4.5:1 (ui-ux §contrast). Fix: choose the preset by active scheme (`PRESETS[dark ? 'dark' : 'light']`, scheme from MUI `theme.palette.mode`/`t.vars`), or read `getComputedStyle` of the var; add a dark case to ColourOption.test.
- web/src/components/Avatar.tsx:24 (used by CategoryChartCard.tsx:~39,~86 tiles and RegretCard.tsx:~28): `textOn(color)` gets `var(--pal-N)`, not hex, so always white. 424 fixed Chip/TagChip/Meter/RankList only. Fix: `textOn(hexOf(color) ?? color)` (plus the dark-scheme fix above).
- .claude/tasks/382 (Result): per-card component render tests (data/empty/loading/error), month-change request-count and rating-no-refetch e2e not done; manager note says the cap e2e can pass vacuously. Send back to tester: assert which two cards show.
Minor
- web/src/features/overview/insightHooks.ts:~40 heatmap uses key `overview.heatmap(month)` with same `fetchSpendingRows` as `overview.spending(month)` (chartHooks.ts usePaceCard, heroHooks useDetailCard): second identical request per month. Reuse `queryKeys.overview.spending(month)`.
- CategoryChartCard.tsx:~28-33 and ~65-69: `other` row builder duplicated (WhereCard/TagCard). Extract one helper in the file or service (DRY).
- CategoryChartCard.tsx:~49 `allCats` and ~75 `allTags` text Buttons lack `sx={{ minHeight: 44 }}` (every other overview button has it). Better: put the 44px floor in the Card `action` slot or theme.
- CategoryChartCard.tsx TagCard: failure is silent (no retry) - matches old screen, ok; `retry={() => undefined}` passed to ChartState is dead, make `retry` optional.
- RegretCard.tsx/UsdCard.tsx: `<Money>` without `currency` relies on its default EGP; pass `currency="EGP"` explicitly.
Ponytail: nothing to delete beyond the duplicates above.

**Fixes applied (follow-up):** minors/major from review resolved in overview/report/checkin files (heatmap shares spending key, otherRow deduped + 44px buttons, TagCard dead retry removed, explicit EGP currency; CARD_SAVE_KEYS += report/review, ReportBody keyed on params, Change disabled while busy, Back invalidates once).
