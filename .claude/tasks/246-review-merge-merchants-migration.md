# 246 — Review: migration 024 (merge_merchants, v_merchants, guard change)

- **Role:** reviewer
- **Complexity:** complex   → model: opus (security review of an owner RPC, grants and a trigger)
- **Status:** done (approved after re-review; M1 closed)
- **Depends on:** 245
- **Can run in parallel with:** 248, 249

## Goal
Read-only security and correctness review of `supabase/migrations/024_merge_merchants.sql` and `supabase/tests/live/024_check.sql` before they touch the live database.

## Context (read only these)
- `.claude/tasks/245-merge-merchants-migration.md` (spec + known limits)
- `supabase/migrations/024_merge_merchants.sql`, `supabase/tests/live/024_check.sql`
- `supabase/migrations/020_sms_edits_hidden.sql` (`transactions_guard`, to diff against), `supabase/migrations/021_subscription_links.sql`, `supabase/migrations/003_owner_rls.sql`
- `.claude/skills/code-quality` security checklist

## Acceptance criteria
- [ ] The review checks each item and reports a finding or "OK" for it:
  - `is_owner()` runs before any write;
  - `search_path = ''` and every name schema-qualified;
  - execute not granted to `anon` or `public`;
  - there is no way for a client to set `app.merging` or bypass the guard;
  - the guard body is otherwise identical to 020;
  - all FKs to `merchants` are covered;
  - the link collision rule matches the 245 spec;
  - all-or-nothing on errors;
  - no injection through `merge` ids;
  - the check script uses made-up data only and rolls back.
- [ ] Findings are rated critical / major / minor. Critical or major findings send 245 back to the executor. Two critical rounds escalate per CLAUDE.md.
- [ ] Status and Result are updated. One WORKLOG entry is appended with `>>`.

## Out of scope
- Editing any file other than this task file and the WORKLOG.

## Result
<!-- Filled by the agent when done. -->

Reviewed (read-only, not executed): `supabase/migrations/024_merge_merchants.sql`, `supabase/tests/live/024_check.sql`, against 020 guard, 001/003/011/016/018/021 and `mac-sync/sync.py`.

**Verdict: changes requested (1 major). Do not apply (247) until it is decided.**

Major
- M1. Sync gets stuck after any merge of a merchant that has a detected subscription. `sync.py` sends subscriptions in a separate `ingest()` call with no `tx` (sync.py:358-359). `ingest()` creates merchants only from `p->'tx'` (018), then `delete from subscriptions; insert ...` with the Mac's merchant ids, which are built from ALL local SMS, so they still use the merged-away id. `subscriptions.merchant_id` is an FK with no on-delete action, so the insert fails and the whole call rolls back. `main()` does not catch it, so `.sync_state.json` is not saved. Rates and logos are not filled either. Every later incremental sync repeats the failure. It recovers only when a new SMS for that old descriptor arrives in the same batch, or after `--full`, which re-creates the old merchant. The 024 header's known limit ("merged subscriptions can come back under the old merchant id") is wrong: they fail, they do not come back. The check does not cover this. Fix: an owner or manager decision, because it is outside 245's scope ("ingest() not changed"). The smallest fix is a new migration: `ingest()` also does `insert into public.merchants (id) select distinct x->>'merchant_id' from p->'subscriptions' ... on conflict do nothing` before the subscriptions insert. That matches the tx path and the existing known limit (the old merchant reappears, empty). The header's known-limit text must then be corrected. This is a security-sensitive `ingest()` change, so the model is sonnet or higher. Alternative: sync.py remaps ids, but it has no merge map. Either way, add a check case: after a merge, an ingest with subscriptions for the merged id succeeds.

Minor
- m1. 024:179. The `for update` lock is taken after validation. A concurrent merge or delete can remove a validated id. The update then fails on the FK and the whole call rolls back, so this is safe, only with a less clear error. Single owner, so leave it.
- m2. The check script is unexecuted. Only static reading was done. Syntax looks right; see below.

Checklist
- is_owner() first, before any read or write that leaks: OK (024:156). Non-owners get 42501 before any existence check, so there is no id oracle.
- search_path = '' and names qualified: OK. Unqualified names are only pg_catalog built-ins (set_config, unnest, cardinality, array_ndims, row_number, jsonb_build_object, count). pg_catalog is always searched first, so they cannot be hijacked. Same as 001.
- Execute not granted to anon/public: OK (revoke from public, anon; grant authenticated). The check asserts it, including no PUBLIC aclitem.
- Client setting app.merging: OK, no bypass found. PostgREST exposes only the public schema; set_config is in pg_catalog. PostgREST itself sets only `request.*`/role GUCs. JWT claims go to `request.jwt.claim(s)`, not `app.*`. No public function runs dynamic SQL (the only `execute format` is 009's migration-time DDL). ALTER ROLE/DATABASE SET needs privileges clients lack. The flag is transaction-local, every PostgREST request is one transaction, and the RPC sets it back to 'off' before returning; on error the tx aborts. Even if set, it would only relax merchant_id, under owner RLS.
- Guard otherwise identical to 020: OK. Diffed: only the `merging` constant and the two `case when merging` substitutions differ.
- Spec deviation (statement rows may change merchant_id while merging): ACCEPTED. Statement rows can carry merchant_id (016), and without it any merge touching one raises. Every other column stays frozen, and the check proves a direct statement merchant_id update still fails.
- All FKs to merchants covered: OK (transactions, subscriptions, subscription_links; there is no other `references` in 001-023). Trigger side effects checked: merchants_categorise (insert/update only), logo resets (update of app_domain only), and touch_updated_at on links are harmless.
- Link collision rule: OK. row_number over (currency, amount) ordered by kept-first, updated_at desc, id. subscription_links.id is a bigint identity, so "lowest id" is deterministic. The delete happens before the move, so subscription_links_match (merchant_id, currency, amount) stays unique.
- All-or-nothing: OK (one plpgsql call; any raise or FK error rolls back).
- No injection via merge ids: OK (no dynamic SQL; ids are only bound values).
- Check script: made-up ZZTEST data, year 2000, example.com; one transaction; ends with the deliberate error and `rollback;`; the owner_uid override is rolled back. The expected counts were recomputed by hand and match: moved_tx 5, moved_subs 2, moved_links 3, dropped 3; A = 2/130.00/2000-05-14; K after = 5/210.00/2000-05-15. The jsonb text compare is canonical on both sides.
- Syntax (static): no errors found. `merge` is an unreserved keyword (PG15+) and is legal as a parameter name. `perform ... for update` is valid. `group by m.id` is valid (PK functional dependency). Nested dollar quotes ($mig$/$sql024$/$$) do not clash. Column grants on transactions (003/004/011) exist for merchant_id/amount/occurred_at/currency, so the guard tests reach P0001, not 42501.

### Re-review (M1 fix, owner-approved change to ingest() inside 024)
**Verdict: Approved.** M1 is closed. There are no new critical or major findings.
- ingest() diffed against 018: the only difference is the new `insert into merchants ... from jsonb_array_elements(p->'subscriptions') ... on conflict (id) do nothing` at the top of the `if p ? 'subscriptions'` branch, before the delete and insert. Its display_name rule is the same as the tx path's.
- Security unchanged: `security definer`, `set search_path = public`, the fail-closed token check comes first (before any write), `revoke all from public, authenticated`, and `grant execute to anon`. `create or replace` keeps the ACL. The new insert runs only after the token check, and a token holder could already create merchants through the tx path, so there is no new capability.
- The header now says ingest() is changed and why. The known limit is corrected: the old merchant comes back empty and the sync does not fail. The "not changed" line now lists only merchant_categories() and the token RPCs.
- Check: the embed is IDENTICAL (check_embed.py was re-run). The fingerprint now covers merchant_categories() only. A new assertion covers ingest() (definer, search_path=public, execute for anon only, no PUBLIC). The M1 case: anon ingest() with only subscriptions for merged-away A succeeds; A is re-created with display_name = id, tx_count 0 and spent 0; the subscription is stored on A; the merged transactions stay on K. The made-up `ingest_token` and the subscriptions rebuild stay inside the rolled-back transaction, and the header says so.
- Syntax (static): no errors found in the new SQL.
- Nit: merchants re-created by the subscriptions path are not counted in `merchants_added`. That only affects the sync's printout, so leave it.
- Nit (for 250, the UI): a merged subscription merchant reappears as an empty row (0 tx) after the next sync. This is the documented limit; the Merchants screen may want to make 0-tx rows less prominent or say why they are there.
- Still unexecuted: the live check proves itself only when 247 runs it.
