# 329 — Migration 031: merchant aliases make a merge permanent across syncs

- **Role:** executor
- **Complexity:** complex   → model: opus (changes `ingest()`, `merge_merchants`, grants and RLS; security-sensitive)
- **Status:** done (not applied; task 333 applies it)
- **Depends on:** none
- **Can run in parallel with:** 331 (different files)
- **Files:** `supabase/migrations/031_merchant_aliases.sql` (new) only. **Do NOT apply it** (task 333 applies it after the owner's OK).

## Goal
Solve 024's two "Known limits": after `merge_merchants(keep, merge)`, a later SMS or a Mac-detected subscription that still names a merged-away merchant must land on the kept merchant, and must never re-create the old merchant.

## Context (read only these)
- `supabase/migrations/024_merge_merchants.sql`: header "Known limits"; the latest `ingest(p jsonb)` body (no later migration redefines `ingest`).
- `supabase/migrations/029_merge_keeps_sub_links.sql`: the latest `merge_merchants` body (start from it verbatim).
- `docs/ARCHITECTURE.md` → Data model, Security (do not edit it here; task 333 does).
- `mac-sync/sync.py` → `subscriptions()` (L315) and `main()`: subscriptions arrive in their own `ingest()` call with no `tx`; each row's `id` is unique per sync and `merchant_id` is the raw descriptor id.

## Design (decided; follow it)
1. **Table** `public.merchant_aliases(id text primary key, merchant_id text not null references public.merchants(id))`, plus `check (id <> merchant_id)`. `id` = merged-away merchant id (it has no merchants row any more, so no FK on `id`). `merchant_id` = the live kept merchant. No `on delete cascade`: merchants are deleted only by `merge_merchants`, which repoints aliases first, so a missed repoint fails loudly. RLS enabled, **no policies**; `revoke all ... from public, anon, authenticated`. Only the two security-definer functions below read or write it.
2. **merge_merchants(keep, merge)**: 029's body unchanged, plus, before `delete from public.merchants`:
   - `update public.merchant_aliases set merchant_id = keep where merchant_id = any(merge);` (chains stay flat: A->B, then B into C, gives A->C);
   - insert one alias per merged id -> keep, `on conflict (id) do update set merchant_id = excluded.merchant_id` (a re-created legacy merchant merged again);
   - `delete from public.merchant_aliases where id = keep;` (keep is a live merchant the owner chose; an alias with its id would divert its SMS; this also removes a would-be self-alias).
   - Return json gains nothing (YAGNI). Grants, `security definer`, `search_path = ''` and `is_owner()` first stay as 029.
3. **ingest(p)**: 024's body unchanged, plus a mapping `coalesce(a.merchant_id, mid)` via `left join merchant_aliases a on a.id = mid`:
   - tx path: both the `insert into merchants` and the `insert into transactions` use the mapped id, so a merged-away id is never re-created and its new transaction lands on the kept merchant. Re-ingest of an existing tx id stays `on conflict ... fee_egp only` (an old row is not moved; merge already moved it).
   - subscriptions path: the `insert into merchants` and the `insert into subscriptions` use the mapped id. After mapping, two rows can share `(merchant_id, currency, amount)` (one detected on the old descriptor, one on the new); keep one per key: the newest `last_charge`, then the lowest `id` (`distinct on`). Rows with a null/empty merchant are kept as today.
   - Token check first, `security definer`, `search_path = public`, signature, `revoke ... from public, authenticated` and `grant execute ... to anon` exactly as 024.
4. **Header comment** in 024/029 style: what changes and why, grants and why a client cannot write aliases, "NOT APPLIED by the task that wrote it (329). Task 333 applies it after review 332, with the owner's go-ahead.", known limits: merges done before 031 have no alias (task 331/335 handle the live case); `merchant_categories(token)` does not return alias ids (only the detection label uses it); manual transactions with a merged-away id still fail the FK (no change).

## Acceptance criteria
- [ ] New file `supabase/migrations/031_merchant_aliases.sql`; no applied migration edited (`git diff --stat supabase/migrations` shows only the new file).
- [ ] Table, check, RLS on with no policies, and revokes as in Design 1. No grant to `anon` or `authenticated` on the table.
- [ ] `merge_merchants` = 029 body + the three alias statements before the merchants delete; grants repeated as 029.
- [ ] `ingest()` = 024 body + alias mapping in both merchants inserts, the transactions insert and the subscriptions insert; dedupe per `(merchant_id, currency, amount)` keeping newest `last_charge`, then lowest `id`; grants repeated as 024.
- [ ] No other function, view, table or grant changes.
- [ ] Header lists changes, grants reasoning, NOT APPLIED note and known limits as in Design 4.
- [ ] No real merchant names, SMS text or amounts anywhere in the file.
- [ ] `graphify update .` run.

## Out of scope
- Applying the migration, tests (330), the cleanup of stale merchants (331, 335), web or Mac changes, ARCHITECTURE (333).

## Result
- **Files:** `supabase/migrations/031_merchant_aliases.sql` (new). No other file changed; no applied migration edited (`git diff --stat supabase/migrations` is empty; the new file is untracked).
- **What:** table `public.merchant_aliases` (PK id, FK merchant_id, `check (id <> merchant_id)`, RLS on, no policies, `revoke all ... from public, anon, authenticated`); `merge_merchants` = 029 body + the three alias statements before the merchants delete; `ingest()` = 024 body + alias mapping (left join on the sent id) in both merchants inserts, the transactions insert and the subscriptions insert, plus `distinct on (merchant_id, currency, amount)` keeping newest `last_charge` (nulls last), then lowest `id`; empty/null-merchant rows kept via `union all`. Grants repeated as 029/024. Header per Design 4.
- **Checked:** `diff` of each function body against 029 / 024: only the alias lines and 031 comments differ. `python3 -I -m unittest discover mac-sync/tests` OK (41). `graphify update .` run. **Not executed against any Postgres** (no local Postgres/Docker; prod not touched by instruction), so SQL syntax/semantics are unverified until task 330/333.
- **Other merchant creators (read-only check):** only `ingest()` inserts into `merchants` (001, 008, 011, 018, 024 all redefine `ingest`; no other function or trigger inserts). `authenticated` has only column `update` grants on merchants (003, 010), no insert; web and `mcp-server/server.py` only PATCH merchants. Trigger `merchants_categorise` (001) fires on the insert but does not create rows.
- **Open:** null `last_charge` sorts last in the dedupe (Design did not say); no index on `merchant_aliases(merchant_id)` (tiny table, YAGNI).

## Owner decisions (2026-12-04)
- Cleanup merges: the owner clicks Merge on the Merchants screen. The main session does not run merge_merchants in SQL.
- Collapsed subscription rows after mapping: the smaller fix is accepted (keep the newest); no sync or token RPC change.
- **Fix round (review 332):** in `merge_merchants` the `delete ... where id = keep` now runs first of the three alias statements (alias keep>X plus merging X into keep used to become keep>keep and fail the check, 23514); header steps reordered. In `ingest()`'s subscriptions insert the mapped id is `nullif(..., '')` and the alias join reads `nullif(x->>'merchant_id', '')`, so a Mac row with merchant_id "" stores null instead of failing the FK; header updated. Re-embedded into `supabase/tests/live/031_check.sql` (check_embed.py: IDENTICAL) with two new assertions (see 330). Still not applied, not run on any database.
