# 330 — Live check for migration 031 (merchant aliases)

- **Role:** tester
- **Complexity:** normal   → model: sonnet (security-sensitive: never below sonnet)
- **Status:** done (written, not run; live run is task 333)
- **Depends on:** 329
- **Can run in parallel with:** 331
- **Files:** `supabase/tests/live/031_check.sql` (new), one line in `supabase/tests/live/README.md`.

## Goal
Prove 031 works and is locked down, in one rolled-back transaction on the live DB, in the same style as `supabase/tests/live/029_check.sql`.

## Context (read only these)
- `supabase/migrations/031_merchant_aliases.sql`
- `supabase/tests/live/029_check.sql` (pattern: guard, verbatim embed skipped when live, ZZTEST data, owner/non-owner via config, `031 PASS: N assertions, 0 FAIL` deliberate error, `031 FAIL: <name>` on first failure)
- `supabase/tests/live/README.md`, `supabase/tests/live/check_embed.py`

## Acceptance criteria
- [ ] Guard: 001..030 live (e.g. 029's `app.sub_relinking` in `merge_merchants` and 030's `v_transactions.subscription_link_id`). 031 embedded verbatim, skipped when live; `python3 -I supabase/tests/live/check_embed.py 031_check.sql 031_merchant_aliases.sql` passes.
- [ ] Merge writes alias: merge ZZTEST_A into ZZTEST_B gives alias A->B; merchant A is gone.
- [ ] Chain: then merge ZZTEST_B into ZZTEST_C gives A->C and B->C (no alias points at a deleted merchant).
- [ ] Re-merge of a re-created id updates its alias (on conflict path); merging into a merchant that has an alias row with its own id removes that alias row; no row has `id = merchant_id`.
- [ ] `ingest()` tx path: an SMS tx with merchant ZZTEST_A lands on ZZTEST_C; no merchants row ZZTEST_A is created; `merchants_added` does not count it.
- [ ] `ingest()` subscriptions path: rows naming ZZTEST_A land on ZZTEST_C, ZZTEST_A is not re-created; two rows that collide after mapping on `(merchant_id, currency, amount)` become one, the newest `last_charge` kept (tie: lowest id); a row with no alias is unchanged.
- [ ] Bad or missing token still raises `bad token` and writes nothing.
- [ ] Security: `anon` and `authenticated` (owner and non-owner) cannot select, insert, update or delete `merchant_aliases`; RLS is on; `has_function_privilege` for `ingest` (anon only) and `merge_merchants` (authenticated only, non-owner refused with 42501) are unchanged.
- [ ] Made-up data only (ZZTEST ids, made-up amounts, year 2000). Real rows never read or printed except as 029_check allows.
- [ ] README line added in the existing style.
- [ ] `python3 -I -m unittest discover mcp-server/tests` and `python3 -I -m unittest discover mac-sync/tests` still pass (no Python changed; confirm nothing broke).
- [ ] Result notes that the live run happens in task 333 (tester does not run SQL against the live DB unless the main session says so).

## Out of scope
- Editing the migration (report problems back instead), `rls_check.sql`/`views_check.sql` rewrites.

## Result
Files: `supabase/tests/live/031_check.sql` (new, 430 lines), one line in `supabase/tests/live/README.md`.
Covered: guard 001..030; 031 embedded verbatim (check_embed.py: IDENTICAL), skipped when live; table shape, RLS on, no policies, no public/anon/authenticated privilege, check and FK; merge writes A>B and drops A; chain A>C,B>C; ingest tx path (lands on C, no re-create, merchants_added counts only the new one); ingest subscriptions path (mapping, collision keeps newest last_charge then lowest id, unaliased and null-merchant rows kept); bad, empty, null, missing token raise `bad token`, nothing written; re-created id re-merged updates alias; keep with own alias row removes it; no self/dangling/live-id alias; anon, owner and non-owner cannot select/insert/update/delete merchant_aliases; non-owner merge 42501; ingest and merge_merchants privileges unchanged.
Checked: embed script IDENTICAL; `unittest discover mcp-server/tests` OK (58), mac-sync tests OK. The SQL itself was NOT executed anywhere (no database run, per instruction); first run is task 333 and may need small fixes to the test.
Note: an empty-string merchant_id in a subscriptions row fails the merchants FK both before and after 031 (pre-existing 024 behaviour), so the check uses a missing key instead.
Update after review 332 (executor, 329 fix round): 031 re-embedded (check_embed.py: IDENTICAL). Added: subscription row `zztest-al-s9` with merchant_id "" is stored with a null merchant (subs expectation and the bad-token count 6 -> 7 updated); `zztest-al-t6` sent as merged-away A lands on D, which holds exactly one link, and gets that link with source 'auto' (028 rule). The existing "keep with own alias row" step (alias E>C, merge C into E) is the review's Major case: it fails with 23514 on the old order and passes now. Still not executed against any database.
