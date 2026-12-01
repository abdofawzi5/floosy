# 281 — Migration 029: merge_merchants keeps transaction→subscription links

- **Role:** executor
- **Complexity:** complex   → model: opus (redefines a data-moving function; never below sonnet)
- **Status:** done (written, NOT applied; 274 applies)
- **Depends on:** 272 (column and trigger names)
- **Can run in parallel with:** 282 (different files)
- **Files:** `supabase/migrations/029_merge_keeps_sub_links.sql` (new), `supabase/tests/live/029_check.sql` (new), `supabase/tests/live/README.md` (one line)

## Goal
When merchants are merged, transactions keep the subscription they belong to. Today 024 deletes duplicate links (a link per currency and amount, where the kept merchant's link wins). With stored links, those rows would lose their hand-set link through `on delete set null`.

## Context (read only these)
- `supabase/migrations/024_merge_merchants.sql` lines 1-30 and 158-215 (`merge_merchants`, the link step at ~L196-204)
- `supabase/migrations/028_subscription_link_tx.sql` (from 272: triggers, `app.sub_relinking`, `sub_link_rule`)
- `supabase/tests/live/024_check.sql`

## Spec
- `create or replace function public.merge_merchants(...)`: 024's body, with the same signature, grants and security.
- Before deleting a duplicate link, repoint `transactions.subscription_link_id` from the dropped link to the kept one, keeping each row's source. Do this with the relink setting on, so rows are not marked manual.
- After the merge, the 028 triggers re-run the rule for `auto` rows of the kept merchant. State in a comment whether 028's triggers already cover this, and do not repeat it if they do.
- Header: what changed versus 024, and why.

## Acceptance criteria
- [x] No earlier migration is edited; the signature, grants and `security` match 024.
- [x] `029_check.sql` (ZZTEST, rollback, deliberate PASS error) shows:
  - a `manual` row linked to a dropped duplicate link ends up on the kept link, still `manual`;
  - a `claude` row is kept the same way;
  - `auto` rows follow the rule for the kept merchant;
  - 024's existing assertions still pass.
- [x] `check_embed.py` prints IDENTICAL; README has one line for it.

## Out of scope
- `v_transactions` (282). Applying (274).

## Result
Executor (opus), 2026-12-02. Not applied; no live DB touched. No local Postgres here, so 029_check.sql was NOT run; 274 runs it.
- `supabase/migrations/029_merge_keeps_sub_links.sql` (new): `create or replace merge_merchants(keep text, merge text[]) returns jsonb`, 024's body; security definer, `search_path = ''`, revoke public/anon, execute to authenticated (repeated). Change: losers and winners computed once into `drop_ids`/`win_ids` (same ordering as 024); before the delete, rows on a losing link with source `manual` or `claude` are repointed to the winner with `app.sub_relinking = 'on'` (source kept), then `'off'`. Rows of any merchant are repointed (a hand link from another merchant follows the subscription). Result json unchanged.
- Auto rows: not repointed. The header states why 028's triggers already cover them (merchant move re-runs the rule; before-delete trigger on a leftover; after-update-of-merchant_id on moved links re-runs keep's auto rows; with no moved link keep's link count never changes).
- `supabase/tests/live/029_check.sql` (new, 525 lines): guard 001..027; embeds 028 and 029 (each skipped when live). Part 1 = all of 024_check's fixtures and assertions (fingerprint widened to ingest, guard, 028's rule and triggers, merchant_categories) plus link state: manual on dropped a5 -> k5/manual, claude on dropped b7 -> a7/claude, another merchant's manual on dropped b11 -> a11/manual, manual on moved a7 kept, auto rows -> none (keep ends with 4 links). Part 2: R<-S (s3 dropped, no link moves) and P<-Q (q4 moves): auto rows follow the kept merchant's single link; manual/claude kept; atm none. Also asserts app.sub_relinking off after success and after failed calls, and the signature.
- `check_embed.py 029_check.sql 028_subscription_link_tx.sql 029_merge_keeps_sub_links.sql`: both IDENTICAL.
- `supabase/tests/live/README.md`: one sentence for 029_check.
- Plan note: 029_check embeds 028, so 274 can run it before or after applying 028. If 028 changes after review 273, re-copy the embed (re-run check_embed.py).
