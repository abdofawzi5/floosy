# 335 — One-time cleanup: re-merge stale merchants the owner confirms

- **Role:** executor (main session; the owner confirms each pair)
- **Complexity:** complex   → model: opus (writes live data; owner-only function)
- **Status:** done
- **Depends on:** 333 (031 live), 331
- **Can run in parallel with:** 334
- **Files:** live DB only. No repo change. Never paste real merchant ids, names or amounts into the repo, the WORKLOG or a commit message.

## Goal
Fix merges done before 031: give each confirmed stale merchant an alias and remove it, using the existing `merge_merchants` (which after 031 moves its `subscriptions` rows, resolves its links per (currency, amount): the kept merchant's link wins and the duplicate is deleted, else the link moves; then deletes the stale merchant and writes the alias). No new SQL function.

## Steps (in order)
1. Run `supabase/tests/live/stale_merchants_preview.sql` (read-only) with `execute_sql`. Show the rows to the owner in chat only.
2. The owner confirms which `(stale_id, keep_id)` pairs to merge. The live case (X into X.COM) must be among them; check its `link_conflicts`: 1 means X's duplicate link is dropped (X.COM already has a link with that currency and amount), 0 means it moves to X.COM.
3. For each confirmed pair, **the owner** merges it in the web app: Merchants screen, Merge, keep = `keep_id`, merge = `stale_id` (default; no impersonation). Alternative only if the owner asks: the main session runs `merge_merchants(keep_id, array[stale_id])` in one transaction with `request.jwt.claims` set to the owner's uid read from `private.config` (never printed).
4. Re-run the preview: the merged pairs are gone.

## Acceptance criteria
- [ ] Owner confirmation of the pair list recorded in Result (count only, no names).
- [ ] For each pair: `merchant_aliases` has `stale_id -> keep_id`; no `merchants` row `stale_id`; no `subscriptions` or `subscription_links` row on `stale_id`.
- [ ] Live case: X.COM has exactly one link per (currency, amount) that X had; the X.COM charges keep their link and source (029 behaviour).
- [ ] After the next sync: still no `merchants` row X and no `subscriptions` row on X; the detected row(s) are on X.COM, one per (currency, amount).
- [ ] Review card D ("Not linked to an app") no longer shows the X row.

## Out of scope
- Merchants the preview lists that the owner does not confirm; guessing aliases for merchants that have not come back.

## Result
- Preview: 1 pair; owner confirmed it and merged it on the Merchants screen (2026-12-04).
- Live (main session, 2026-12-04): 1 alias stale>keep; 0 merchants rows, 0 subscriptions, 0 links on the stale id; keep has 0 duplicate links and 0 duplicate subscriptions per (currency, amount); 9 keep charges linked, 0 auto-unlinked; 0 keep subscriptions since 2025 whose last charge is unlinked (card D empty for it).
- Pending owner: the after-next-sync recheck.

## Owner decisions (2026-12-04)
- Cleanup merges: the owner clicks Merge on the Merchants screen. The main session does not run merge_merchants in SQL.
- Collapsed subscription rows after mapping: the smaller fix is accepted (keep the newest); no sync or token RPC change.
