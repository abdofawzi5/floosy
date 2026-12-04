# 332 — Security review: migration 031, its live check and the stale-merchant preview

- **Role:** reviewer
- **Complexity:** complex   → model: opus (reviews `ingest()`, grants and RLS)
- **Status:** changes requested (1 major -> executor 329, then 330 re-run)
- **Depends on:** 329, 330, 331
- **Can run in parallel with:** none
- **Files:** read-only.

## Goal
Find anything that would let a client write aliases, break the sync, lose data or leave an alias pointing nowhere, before the owner is asked to apply.

## Context (read only these)
- `supabase/migrations/031_merchant_aliases.sql`, diffed against the `merge_merchants` body in `029_merge_keeps_sub_links.sql` and the `ingest` body in `024_merge_merchants.sql`
- `supabase/tests/live/031_check.sql`, `supabase/tests/live/stale_merchants_preview.sql`
- `docs/ARCHITECTURE.md` → Security

## Acceptance criteria
- [ ] Diff check: the only body changes are the ones listed in task 329's Design; signatures, `security definer`, `search_path`, token check order, revokes and grants match 024/029.
- [ ] `merchant_aliases`: RLS on, no policies, no grant to `anon`/`authenticated`; no API path writes it except `merge_merchants` (owner only).
- [ ] Chains: no path leaves an alias pointing at a deleted merchant, a self-alias, or a cycle; merge order (repoint aliases before merchants delete) is correct under the FK.
- [ ] `ingest()`: mapped ids always exist (FK holds); the subscriptions dedupe cannot drop rows with distinct keys; a sync with no aliases behaves exactly as before; nothing a token holder sends can create or change an alias.
- [ ] Interaction with 028 triggers: transactions inserted on the mapped merchant get the same auto link rule as any new row.
- [ ] Live check covers every task 329 criterion, uses made-up data only, and never commits.
- [ ] Preview SQL is read-only and has no real data.
- [ ] Findings listed as critical / major / minor with file:line. Critical or major goes back to the executor (329/330/331); a second critical on the same task escalates per CLAUDE.md.

## Out of scope
- Writing code.

## Result
Verdict: CHANGES REQUESTED (1 major). Security posture is fine; one ordering bug in merge_merchants.

Diff vs 029 (merge_merchants) and 024 (ingest): only the Design changes; signatures, security definer,
search_path ('' / public), token check first, revokes and grants identical. ingest() not redefined after 024
(026/028 say unchanged). merchant_aliases: RLS on, no policies, revoked from public/anon/authenticated; only
merge_merchants (owner-checked) writes it; ingest only reads it, so a token holder cannot create/change an alias.
028 trigger: transactions insert carries the mapped merchant_id, so the auto link rule sees the kept merchant.
Dedupe: with no aliases the Mac never sends two rows with the same (merchant, currency, amount) (one group per
merchant; SPLIT_BY_AMOUNT groups differ by cur/amt), so behaviour is unchanged. last_charge is always set by the
Mac (analyze.py:129, last_any date), so "nulls last" never fires; it is still the right order (unknown loses).
Live check: one transaction, ends in a deliberate raise then rollback, ZZTEST/year-2000 data only. Preview: one
read-only select, no data in the file.

MAJOR
- supabase/migrations/031_merchant_aliases.sql:111-115 (and the embedded copy at 031_check.sql:136-140): the
  `delete ... where a.id = keep` runs AFTER the repoint. If an alias keep>X exists and X is merged into keep,
  line 111 sets it to keep>keep and the check constraint aborts the whole merge (23514). The check's own
  scenario at 031_check.sql:391-393 hits this exactly, so the check will FAIL as written. Reachable live via a
  race: a sync whose merchants insert waits on a merge's row lock re-creates the merged id after commit
  (alias already exists), leaving a live merchant with an alias. Fix: move line 115 to be the first of the three
  alias statements; re-embed in 031_check.sql (check_embed.py) and re-run.

SHOULD-FIX: none.

NIT
- 031_merchant_aliases.sql:209 / Mac sends merchant_id "" (analyze.py:130 `last.get('m','')`, empty merchant
  group): the subscriptions insert keeps "" (not null), which fails the subscriptions.merchant_id FK. Pre-existing
  in 024 (not a regression); `nullif(mid,'')` would close it. The check covers only a missing key (s7/s8), not "".
- 031_check.sql: no assertion that the 028 auto link fires on a tx mapped by an alias (correct by reading).
- stale_merchants_preview.sql:39-40: ids with `_`/`%` act as LIKE wildcards; suggestions only, owner confirms.
