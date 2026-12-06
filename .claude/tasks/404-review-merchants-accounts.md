# 404 — Review Merchants and Accounts

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** done
- **Depends on:** 403
- **Can run in parallel with:** 383, 389, 394, 399, 409, 415

## Goal
Review tasks 401–403.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md` (rules every task assumes)
- .claude/tasks/401-*.md to 403-*.md

## Acceptance criteria
- [ ] Read-only review of the diff for tasks 401–403 against `_react-migration-rules.md`, `code-quality` §5/§7/§8 and `ui-ux-standards` §10.
- [ ] Findings in Result, each ranked critical / major / minor with `file:line` and a concrete fix.
- [ ] Any critical finding sends the named task back to `executor` (escalate one model level on a second failure, per CLAUDE.md).
- [ ] Task file `Status` and `Result` updated; one WORKLOG entry appended.

## Out of scope
- Editing code.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Review of 401-403. No critical, no major. Verdict: approved with minors.
Minor:
1. web/src/features/merchants/useMergeFlow.ts:46 (add) - RPC rejects more than 50 merchants (migration 024 line 170); UI has no cap, user gets generic m_fail. Fix: disable add / hide candidates at 50.
2. web/src/pages/accounts/index.tsx:23 - tags.isError ignored; rows then say "No tags" and the dialog "no tags" (misleading, no data loss since tag_ids come from v_accounts). Fix: show a Notice or include tags.isError in the error branch.
3. web/src/features/accounts/AccountRow.tsx:23 - each row calls useT/useUiStore; pass t and lang from the page like MerchantRow does (consistency, not a bug).
4. web/src/features/merchants/hooks.ts:9 - CATEGORY_KEYS omits subscriptions.all although subscriptions own category/merchant display; check if Subscriptions shows merchant category, else fine.
5. 401 Result says tag chips have no colour, but AccountRow/AccountEditDialog pass palVar colour to TagChip/TagToggles: update the note or confirm the component uses it.
6. Not checked by eye (375/1280, AR, dark) by 401/402; only e2e smoke. Needs a manual pass.
Verified OK: merge only after ConfirmDialog (Back/Escape send no RPC, tested), double-submit guarded, ids deduped by Combobox, DB enforces owner/limits; only listed keys invalidated (also on failed save); card shown only as last 4 via mask(); no colour literals in scope; IconButton 44px via theme; no dropped feature vs old accounts.js/merchants.js (domain field kept behind withDomain).


Fixes applied (minors 1-5): merge picker capped at 50 (useMergeFlow MAX, old screen had no message) + test; accounts page shows warn Notice when tags fail (tagsErr EN/AR); AccountRow takes t/lang as props; CATEGORY_KEYS adds subscriptions.all (Subscriptions rows show category) + tests updated; note on tag colour corrected in 402 Result (it was 402, not 401).


Fixes applied (minors 1-5): merge picker capped at 50 (useMergeFlow MAX, old screen had no message) + test; accounts page shows warn Notice when tags fail (tagsErr EN/AR); AccountRow takes t/lang as props; CATEGORY_KEYS adds subscriptions.all (Subscriptions rows show category) + tests updated; note on tag colour corrected in 402 Result (it was 402, not 401).
