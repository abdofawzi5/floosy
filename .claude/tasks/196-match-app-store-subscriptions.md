# 196 — Data: link Apple-billed charges to the owner's App Store subscriptions

- **Role:** executor
- **Complexity:** normal   → model: sonnet (data matching with owner checks, no code)
- **Status:** done
- **Depends on:** 195
- **Can run in parallel with:** none
- **Owner approval:** Owner approves the match table before rows are written.

## Goal
Match the owner's App Store subscription list to Apple-billed card charges and detected `subscriptions` rows, then create link rows (name, plan, amount, currency, cycle, next renewal, app_domain when known) with `set_subscription_link`.

## Context (read only these)
- **Private data:** the owner's App Store list lives only at `/private/tmp/claude-503/-Users-abdofawzi5--claude-spares-spare-dnrQ6A/98529c1d-fff0-4c1e-8d90-94795583aec8/scratchpad/app-store-subs.md`. Read it from there. NEVER copy its contents (app names, plans, prices, dates) into the repo: no task files, docs, tests, commit messages or WORKLOG text. Refer to it only by path and by counts.
- Read data with the floosy MCP tools (transactions search for the Apple merchant, subscriptions) or Supabase MCP `execute_sql` read-only selects. Writes only through `set_subscription_link` (RLS applies).
- Match rule: same currency and amount, charge dates consistent with the cycle and the listed renewal date. Ambiguous (same price for two apps, price changed) goes to the owner as a question, not a guess. List items with no SMS charge yet get a link row with merchant_id null if the schema allows, else are reported.
- .claude/tasks/191-*.md (schema), .claude/tasks/194-*.md (tools)

## Acceptance criteria
- [ ] Before writing, the proposed match table is shown to the owner in chat (not in any file in the repo) and approved.
- [ ] One link row per approved match; counts (matched / no charge yet / unmatched charges / ambiguous) in Result, no names or amounts.
- [ ] `git grep` for each app name from the private list finds nothing in the repo (run it, report "0 hits"; do not paste the names).
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Schema or code changes, any copy of the private list into the repo.

## Result
Phase 1 only (proposal, nothing written to the DB, no repo files besides this note). Read-only via supa.get as owner. Counts: list items 15 | matched to charges 14 (8 with detected row, 6 charge-only) | unlinkable 1 (cancelled, no price; amount is NOT NULL) | ambiguous 1 (price change) | unmatched active Apple charges/rows 4. Proposed table kept in the private scratchpad. Status stays todo: awaiting owner approval, then phase 2 (set_subscription_link writes + git grep check).

Phase 2 (main session, owner approved in chat 2026-12-01; subagent write was blocked by permissions, owner then told main to run it): 14 links written via set_subscription_link, list_subscription_links = 14. 1 item pending owner price (cancelled app). 1 old price left unlinked. Privacy grep over tracked + untracked repo files: 0 hits.
