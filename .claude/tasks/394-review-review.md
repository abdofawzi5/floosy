# 394 — Review the Review screen

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 393
- **Can run in parallel with:** 383, 389, 399, 404, 409, 415

## Goal
Review tasks 391–393.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/391-*.md to 393-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 391–393 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Review result (reviewer, tasks 391-393) — read-only, no code edited
Verdict: 2 major, no critical. Send 391/392 back to executor for the majors.
Checked OK: layers (pages > features > services), single shared CategoryPick/Combobox/AppDialog (no forks), invalidation limited to named key sets (ASSIGN/PATCH/RATE/RELINK), 2025 cutoff (REVIEW_FROM in reviewRows, G, B-F, H query), RTL (dir=ltr on SMS/pattern/domain, bdi), 44px (theme MuiButton minHeight), plural keys en+ar, Skip/Ask-one-by-one/bulk/rule/partial-rule retry/H order all present vs old screens/review*.js. Added AppDialog options (lead.danger, hideCancel) are small and generic.

MAJOR
1. web/src/features/review/AskCategoryDialog.tsx:~34 `save()`: `await onAssign(); next();`. `run()` (useReviewPage.ts:~50-57) catches errors and returns `{ruleSaved:false}`, so a failed write still advances the walk (item silently skipped, only a "couldn't save" toast). Old dialog stayed on the item. Fix: have `run` return `{ok:boolean, ruleSaved}` (or rethrow) and only call `next()` when ok; also the `assign.isPending` early return must count as not ok.
2. web/src/services/reviewCalc.ts:`matches`/`checkRule` + reviewData.ts:`assignMerchants` insert. "re:" patterns are validated with JS `RegExp`, but the DB evaluates them with Postgres `~*` (001_schema.sql rule_category). JS-only syntax (lookbehind `(?<=`, named groups `(?<n>`) passes the check, is inserted, then rule_category throws on every merchant insert/reapply, which can break ingest. Parity with old screen, but it is a write-path hazard. Fix: reject `(?<` and other non-ARE syntax client-side now; better a new migration adding a validating CHECK/trigger on rules.pattern.

MINOR
- useReviewPage.ts:~60 focus is restored only for inline Assign. After bulk Assign the BulkBar unmounts and focus drops to body; after the dialog walk likewise. Fix: focus the first row picker or the page h1 after bulk.
- useReviewPage.ts focusAt effect and useMissing.ts refocus rely on the refetch render landing after `mutateAsync` resumes (React Query setTimeout batching). Works today, fragile. Fix: set the ref before awaiting.
- useReviewPage.ts:toggleAll/selected: selection can keep ids no longer in rows; "select all" checked test compares sizes. Fix: intersect selected with rows ids.
- useReviewPage.ts:~44 `assign.isPending` guard returns silently and Assign buttons are not disabled (old `busy` also silent). Fix: disable Assign/Save rule while pending.
- RulePanel.tsx:~28 `checkRule`/`otherMatches` run unmemoized on every keystroke for every row; a catastrophic user regex can freeze the tab. Fix: useMemo on [pat, allIds]; cap pattern length (80 already).
- ReviewRow.tsx: merchant name is no longer a heading (old `h2.rv-name`), so heading navigation loses rows. Fix: title as h2 via TxRow option.
- AskOneDialog.tsx: text inputs sit in no form, so Enter does not save (verify against old ask-one). Fix: wrap in form onSubmit.
- RulePanel.tsx: after the rule is saved, changing the row category then pressing save assigns the new category but the rule keeps the old one (parity with old). Fix: lock the picker or note it.
- reviewFixData.ts relinkCharges: guard matching 0 rows still toasts success (parity).
- "Show charges" now navigates to #transactions?merchant= (old opened a dialog); selection state is lost on return. Acceptable, note only.

### Fixes (executor, after review of 391-393)
- Major 1: `run()` returns `{ok, ruleSaved}`; `AskCategoryDialog` calls `next()` only when ok (pending = not ok). Test: `AskCategoryDialog.test.tsx` (fail stays, success advances).
- Major 2 (client only): `reviewCalc.ts` `unsupportedSyntax`/issue `unsupported` rejects `re:` with lookbehind, named groups, `\k<`, `\p{`, `/flags`; message `bad_syntax` EN+AR; `test.each` per case in `reviewCalc.test.ts`. DB CHECK/trigger still not added (no migration, per instruction).
- Minors done: focus after bulk assign and walk close (fallback to first picker), focus ref set before await (reset on failure), selection intersected with live rows, Assign/Save rule/dialog Assign disabled while pending, RulePanel checks memoised (stable `ids` from hook), Enter submits AskOneDialog (form), saved rule now follows a changed category (`assignMerchants` updates the rule's category on re-save), relink writing 0 rows shows `relink_none` notice (`relinkCharges` returns count; `e2e/support/writes.ts` now answers `select=` writes with one row).
- Not done: merchant names as headings. Needs an option on the shared `components/TxRow.tsx` (out of the allowed files). Add `heading?: boolean` there, then pass it from `ReviewRow.tsx`.
- Checked: vitest 1448 pass, eslint clean, playwright e2e/review 21 pass. `tsc` shows errors only in merchants/subscriptions files owned by other agents.

### Heading fix (executor, TxRow heading option)
- Done: `web/src/components/TxRow.tsx` gets optional `heading?: 'h2'|'h3'|'h4'` (title via MUI Typography `component` + `variant="inherit"`, same look; default unchanged). `web/src/features/review/ReviewRow.tsx` passes `heading="h2"` (old `h2.rv-name`). Test added in `web/src/components/Lists.test.tsx` (heading level 2 by role).
- Checked: typecheck, lint clean; vitest src/components src/features/review 351 pass; playwright e2e/review* 21 pass. Not committed.
