# 409 — Review Report and Check-in

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done (reviewed; 1 major sent back to executor for 407/408 checkin)
- **Depends on:** 408
- **Can run in parallel with:** 383, 389, 394, 399, 404, 415

## Goal
Review tasks 406–408.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/406-*.md to 408-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 406–408 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
Reviewed 406-408 (read-only). Verdict: one major, rest minor. RankList colour option (424) IS used: ReportRanks passes `color`, RegretCard passes per-category `color`, RankList forwards it to Meter. Report loads `is_spend` (reportData.ts:6) and uses it for the Biggest list (reportView.ts:87). localStorage holds only week id -> ok/chg/skp per transaction id (checkinProgress.ts), no amounts or text: OK. Report/checkin use shared components, 44px buttons, RTL chevron flip, i18n; no dropped feature found vs old screens.

### Major
- web/src/features/checkin/hooks.ts:15 CARD_SAVE_KEYS = [transactions.all, overview.all] omits `queryKeys.report.all` and `queryKeys.review.all`. A category or tag change in the check-in leaves the Report cached (stale rows, wrong category/tag ranks) and the Review nav badge count stale. detailHooks.ts:12/16 already include them. Fix: add `queryKeys.report.all` (tags and category) and `queryKeys.review.all` to CARD_SAVE_KEYS; update mutations.test.tsx expectation.

### Minor
- features/report/hooks.ts:33-35 `useState(first)` freezes filters at mount: navigating to `#report?cat=x` while Report is mounted (e.g. a drill from elsewhere) keeps old filters unless the page remounts. Fix: key `<ReportBody>` on the params string, or confirm router remounts.
- features/checkin/CheckinCard.tsx:57 "Change" button is not disabled while `flow.busy` (Done/Skip are). Low risk; disable for consistency.
- services/checkinService.ts:21 selects by SPEND_KINDS list, not `is_spend`; matches old checkin.js:56, so no regression, but the Report already trusts `is_spend` (migration 032). Consider one rule for both later.
- features/checkin/useCheckinFlow.ts:47-52 Back runs several mutations in sequence, each invalidating CARD_SAVE_KEYS (N refetch bursts). Acceptable; batch invalidate once if it shows.


## Note (manager)
- 407 dropped the per-category bar colour in the regret list because `RankList` lacks a colour option. Per CLAUDE.md, the fix is a `color` option on `RankList`, not a fork. Flag it if still missing.

**Fixes applied (follow-up):** minors/major from review resolved in overview/report/checkin files (heatmap shares spending key, otherRow deduped + 44px buttons, TagCard dead retry removed, explicit EGP currency; CARD_SAVE_KEYS += report/review, ReportBody keyed on params, Change disabled while busy, Back invalidates once).
