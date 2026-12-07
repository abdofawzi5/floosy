# 449 — Fix: Review can link reviewed charges to an app

- **Role:** executor
- **Complexity:** complex   → model: opus (touches the reviewed lock, a security-definer function and grants)
- **Status:** built (036 not applied; main session applies it, then runs rls_check)
- **Depends on:** 441-448 (done)
- **Can run in parallel with:** none

## Bug
Review → "Not linked to an app" → "Link N charges to <app>" shows "Couldn’t save. Try again.".
`relinkCharges` (web/src/services/reviewFixData.ts) updates `transactions` from the client. The charges are
`reviewed = true` (034 backfilled every row before 2026-12-07), so `transactions_z_reviewed_lock` raises
`transaction is reviewed`. Live: all 3 charges of the reported merchant are reviewed, `auto`, unlinked.
The same call backs every `useRelink` path in web/src/features/review/useMissing.ts: confirm a suggestion
(linkId = link id), "not this, a normal transaction" (linkId = null), and picking or creating an app (finish).

## Owner decision
Allow it. Review may set the subscription link on a reviewed charge only when the charge is still automatic
and unlinked (exactly the guard relinkCharges already has). Nothing else on a reviewed row may change.

## Context (read only these)
- supabase/migrations/034_transaction_reviewed.sql (the lock and its `app.sub_relinking` exception)
- How existing security-definer RPCs authorize the caller (e.g. merge_merchants, delete_statement_batch); follow the same check
- web/src/services/reviewFixData.ts, web/src/features/review/missingHooks.ts
- docs/ARCHITECTURE.md only for the RPC/service pattern

## Plan
1. New migration `supabase/migrations/036_relink_charges.sql` (do not edit 034/035). A function
   `relink_charges(p_ids uuid[]/text[] as the id type is, p_link bigint)` returns int:
   - security definer, `set search_path = ''`, same caller check as the other owner RPCs; grant execute to
     authenticated only; revoke from public and anon.
   - If p_link is not null, it must exist in subscription_links (else raise).
   - `set_config('app.sub_relinking','on',true)`, then
     `update transactions set subscription_link_id = p_link, subscription_link_source = 'manual'
      where id = any(p_ids) and subscription_link_source = 'auto' and subscription_link_id is null`,
     reset the flag to 'off', return row count.
   - Check the lock allows this with no change to the lock (diff is only the two link columns, sys is true,
     flag is on). If transactions_sub_link or transactions_guard rewrite other columns, handle it; do not widen the lock.
   - Header comment in the 034 style (what, why, grants, not changed). Say it is NOT APPLIED; the main session applies it.
2. `relinkCharges` calls `db.rpc('relink_charges', …)` and returns the count. Same signature; callers unchanged.
3. Add a section to supabase/tests/rls_check.sql: anon cannot execute; authenticated can link a reviewed auto
   unlinked charge; a reviewed manual or already-linked charge is not touched (count 0); other columns of a
   reviewed row are unchanged; a non-existent link id raises.
4. Update the unit test(s) that cover relinkCharges, if any, for the rpc call.

## Acceptance criteria
- [x] 036 migration file with the function, grants and header; 034/035 unchanged.
- [x] relinkCharges uses the RPC; `npm --prefix web run typecheck|lint|test` pass.
- [x] rls_check section added with the cases above.
- [ ] After the main session applies 036: linking the reported merchant's 3 reviewed charges from Review succeeds
      and they show as linked; the rows stay reviewed.
- [x] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Changing the lock trigger, the Review UI or texts.

## Result
Files:
- supabase/migrations/036_relink_charges.sql (new): `public.relink_charges(p_ids text[], p_link bigint) returns int`,
  security definer, search_path '', `is_owner()` first (42501 otherwise, as merge_merchants), p_link must exist when
  not null, `app.sub_relinking` on -> guarded update (source 'auto' and link null) -> off, returns row count.
  Execute revoked from public, anon; granted to authenticated. Lock, guard and sub_link triggers unchanged:
  guard writes no other column for a link-only change, sub_link keeps NEW while the flag is on, lock sees sys + flag
  + diff of only the two link columns.
- web/src/services/reviewFixData.ts: relinkCharges calls `db.rpc('relink_charges', { p_ids, p_link })`, same signature.
- web/src/types/database.ts: Functions.relink_charges added (`p_link: number | null`, hand-typed; a regenerated
  type would say `number` and the null call would then fail typecheck, so regenerate with care).
- web/src/services/reviewFixData.test.ts: one test for the rpc call and returned count.
- supabase/tests/rls_check.sql: section I3c (gated on the function existing): anon denied, non-owner denied, owner
  links only the reviewed auto unlinked row (count 1 of 3), linked row keeps every other column (jsonb snapshot)
  and stays reviewed, manual and already-linked rows untouched (and count 0 when only they are passed), null link
  works, unknown link id raises, client update of a reviewed row's link still locked.
Checked: `npm --prefix web run typecheck`, `lint` pass; `test` 1573 passed. rls_check NOT run (036 not live).
Open: criterion 4 (reported merchant's 3 charges link from Review) needs the main session to apply 036 and try it.


## Review (reviewer)
Verdict: no critical, no major. Approved to apply 036.
- Auth/grants/search_path OK: definer, search_path '', is_owner() first (42501), revoke public+anon, grant authenticated.
- Flag: transaction-local, lock also requires sys (current_user not anon/authenticated), diff limited to the two link columns; same pattern as 028/029/031/034. A client cannot reach set_config via the API. Rollback on error resets it.
- guard (026): link-only update writes no other column on sms rows (bank reset to old, bank_values to old). sub_link returns NEW unchanged under the flag. OK.
- Minor 1: for non-sms rows (manual/statement) guard recomputes bank from accounts and, for a manual row with null account and kind <> cash_expense, gives null; one such row aborts the whole RPC (lock or not-null), not a leak. Acceptable; Review lists sms charges.
- Minor 2: p_link is not checked against the transaction's merchant (client path had no check either; owner only). Optional.
- Minor 3: types/database.ts hand-edit (p_link nullable) is overwritten on regenerate; already noted in Result.
- rls_check I3c reads correct against chk expectations ('denied' 42501, 'zero', 'raises' P0001, 'locked'). Not run (036 not live).
