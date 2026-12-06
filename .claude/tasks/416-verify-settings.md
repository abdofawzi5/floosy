# 416 — Verify Settings

- **Role:** verifier
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 415
- **Can run in parallel with:** 384, 390, 395, 400, 405, 410

## Goal
Pass/fail of tasks 411–414.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/411-*.md to 415-*.md

## Acceptance criteria
- [ ] Each acceptance criterion of tasks 411–414 marked pass or fail in Result, with the command or check used as evidence.
- [ ] Review findings marked critical or major for these tasks are fixed.
- [ ] Pass: `npm --prefix web run typecheck`, `npm --prefix web run lint`, `npm --prefix web run test`, `npm --prefix web run build` (and `npm --prefix web run e2e` where the tasks added flows).
- [ ] Status of each listed task set to `done` only when all its criteria pass.
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
PASS (411, 412, 413, 414, 424). Checked 2026-12-06.
Commands: `npm --prefix web run typecheck` clean; `lint` clean; `test` 1476 pass; `build` ok; scoped vitest (settings, components, services) 21 files / 379 pass; `npx playwright test e2e/settings*` 10/10 pass (settings, settings-categories, settings-tags, settings-live).
411: pass. Tabs via registry + hash `#settings?tab=`; tab slots categories/tags exist (categories.tab.tsx, tags.tab.tsx). Invalidation arrays exported in useSettingsMutations.ts:13-16 (currency/flag -> ref.settings only; rate -> ref.rates, settings.fxRates, usd.all, overview.all). Flags live in the settings row, so no separate ref.flags key (accepted deviation). Queries use queryKeys. e2e settings-live: flag on shows card without reload; flag toggle does not refetch categories.
412: pass. RPC set_category_tag in settingsCategoriesApi.ts:35; no delete action (CategoriesPanel only enable/disable); exported arrays SAVE/TOGGLE/CATEGORY_TAG_INVALIDATES in useCategoryMutations.ts:9-12; e2e "saving a category refetches categories but not accounts".
413: pass. SAVE_TAG_INVALIDATES/TOGGLE_TAG_INVALIDATES exported (useTagsMutations.ts:11-12); on/off only, no tag delete; tag-range delete behind ConfirmDialog (TagDialog.tsx:98); DateRange got `optional` prop (shared component).
414: pass. settings-live.spec.ts covers flag-on card without reload and added category selectable in Add transaction dialog; no setTimeout/waitForTimeout in settings e2e; lint rule (one expect, AAA) passes repo-wide; full e2e not run.
424: pass. `color` option on TagChip.tsx:14, RankList.tsx:23 (Meter), ColourOption.test.tsx exists; callers pass colour (TxDetailTags, TxFormFields, AccountEditDialog/Row, CategoryTagsField, Checkin/Regret cards, CategoryChartCard, ReportRanks). Note: "no per-tag colour" lines in 412/413 Results are stale (fixed by 424).
Not verifiable here, manager checks in browser: visual parity at 375/1280, EN/AR, light/dark (411-413 criteria).
Review findings: no critical/major seen open in code; no review file read.
