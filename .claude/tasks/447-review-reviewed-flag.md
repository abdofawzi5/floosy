# 447 — Review: reviewed flag (migration 034 + web)

- **Role:** reviewer
- **Complexity:** complex   → model: opus (security-sensitive: grants, triggers, ingest())
- **Status:** done (changes needed)
- **Depends on:** 446
- **Can run in parallel with:** none

## Goal
Read-only review of 441-446 against CLAUDE.md, `code-quality`, and the lock requirements.

## Context (read only these)
- Task files 441-446, the diff since the commit before 441, `docs/ARCHITECTURE.md` Security

## Acceptance criteria
- [ ] DB: no path lets a client change a reviewed row or its tags (try: each granted column, manual delete, statement batch delete, tags, sub link, PostgREST upsert, unmark+edit in one statement); `anon` gains nothing; `ingest()` and `set_fx_rates` never change a reviewed row; exceptions (merge, link delete) cannot be triggered by a client flag.
- [ ] Migration is new (034), applied ones untouched, view column appended, revokes kept.
- [ ] Web: one shared component per control, no forks; ids with colons not split; only affected query keys invalidated; React text only; EN + AR complete.
- [ ] Findings listed as critical / major / minor in Result; critical or major go back to the owning executor task.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done. -->
Reviewer (2026-12-07). Verdict: changes needed (1 major). typecheck clean; vitest 137 files / 1571 tests pass.

DB (034): no client path found. All authenticated update columns, manual delete, batch delete, upsert-on-conflict, unmark+edit, tag insert/delete covered; transaction_tags has no UPDATE grant, so no repoint. `sys` is false for anon/authenticated, so client cannot reach merge/relink/fx exceptions even if a flag were set. anon gains nothing. ingest skips reviewed rows; set_fx_rates is token-gated and only fills a NULL rate. View column appended, revokes kept, applied migrations untouched.

Major
- Hidden reviewed rows cannot be unhidden or edited from the UI. Backfill reviewed every old row including hidden ones. Hidden rows open TX_DIALOG.form (TransactionList.tsx:63); Unhide (txFormData.ts:56 setHidden) hits the lock. The lock toast says "Mark it not reviewed in Transactions first", but the detail dialog reads v_transactions (no hidden rows), so no unmark path exists. Fix (pick one, owner call): (a) new migration 035 `update transactions set reviewed=false where hidden` and keep hidden rows unreviewable; or (b) add `reviewed` to HIDDEN_COLS (transactionsData.ts:70/76) and show the same lock Notice + "Mark not reviewed" in TransactionForm for reviewed rows. Owner: 444.

Minor
- UnreviewedSection.tsx check button not disabled while pending (design §1 "button is disabled while the write runs"). The early return prevents double writes, but there is no visible or announced state. Fix: add `disabled?: boolean` to IconActionButton (one prop, passed to IconButton) and pass `mark.isPending`. Owner: 445.
- 034 `or new.subscription_link_id is null` clause looks redundant: relink's BEFORE-delete branch clears reviewed rows with app.sub_relinking on before the FK `set null` runs. It widens the exception to any security-definer context that nulls a link. Not client-reachable today. Fix in a later migration if rls_check I3 still passes without it, or add a comment naming the path that needs it. Owner: 441.
- reviewedLock.ts matches message text. Acceptable: the message is fixed in 034, and unit tests pin it. A future upgrade is to keep `code`/`hint` in unwrap. No action now.
- No all-clear test for useReviewPage with unreviewed rows. Add one hook test: rows empty, missing empty, unreviewed non-empty, then allClear false. Owner: 446.

Fixes (2026-12-07, executor): MAJOR resolved by owner decision (a): migration 035_hidden_not_reviewed.sql (unmark hidden reviewed rows, check constraint; NOT applied) plus rls_check I3b. Minor 1: IconActionButton `disabled`, UnreviewedSection passes `mark.isPending`. Minor 4: useReviewPage.test.ts. Minors 2 and 3 skipped by owner.

- 035 applied live by the main session 2026-12-07. Live check (rolled back): 0 rows hidden and reviewed; owner update hidden+reviewed fails with 23514. Main session changed the I3b check expectation from raises (P0001) to error, since a check violation is 23514.
