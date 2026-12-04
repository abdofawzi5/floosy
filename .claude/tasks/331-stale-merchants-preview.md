# 331 — Read-only preview SQL: stale merchants left by past merges

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** 329, 330
- **Files:** `supabase/tests/live/stale_merchants_preview.sql` (new). Read-only: `select` only, no writes, no functions.

## Goal
Merges done before 031 left no alias, and some old merchants were re-created by the sync (live example: merchant X merged into X.COM came back with only `subscriptions` rows and a duplicate `subscription_links` row). Aliases for these cannot be recovered from history, so we do not guess: this query lists candidates for the owner to confirm one by one. The fix itself is task 335 (re-merge each confirmed pair with `merge_merchants`, which after 031 also writes the alias).

## Context (read only these)
- `supabase/migrations/024_merge_merchants.sql` (v_merchants, merge steps), `021_subscription_links.sql` (links table)
- `docs/ARCHITECTURE.md` → Data model (merchant ids are upper-case, normalised by `norm()`)

## Acceptance criteria
- [ ] One `select` (CTEs allowed), runnable as one `execute_sql` query, no writes.
- [ ] A candidate is a merchant S with **zero** transactions (any source, hidden too) that has at least one `subscriptions` row or `subscription_links` row, plus a suggested keep K (a different merchant with transactions) where one of these holds: `upper(K.id)` starts with `upper(S.id)` or the reverse, or the ids are equal after removing non-alphanumerics, or `S.display_name` equals `K.display_name` (case-insensitive). Every matching K is listed; the owner picks.
- [ ] Columns per row: `stale_id`, `stale_display_name`, `stale_subs` (count), `stale_links` (count), `keep_id`, `keep_display_name`, `keep_tx` (count), and `link_conflicts`: count of S's links whose `(currency, amount)` already exists on K (these get dropped by the merge; the others move to K).
- [ ] Ordered by `stale_id`, `keep_tx desc`.
- [ ] Header comment: purpose, read-only, that it only suggests (owner confirms), and that a merchant with no candidate is left alone.
- [ ] No real merchant names, SMS text or amounts in the file.
- [ ] Syntax checked by reading it against the table definitions (do not run it on the live DB; task 335 does).

## Out of scope
- Any write, any new function, the migration, the web app.

## Result
Added `supabase/tests/live/stale_merchants_preview.sql` (single read-only select, CTEs, header comment). Checked by reading against tables in 001/021 (not run on live DB). Note: LIKE prefix match treats `_`/`%` in ids as wildcards, and short ids give noisy matches; owner reviews each pair.
