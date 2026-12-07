# 441 — Migration 034: reviewed flag and lock on transactions

- **Role:** executor
- **Complexity:** complex   → model: opus (schema + grants + triggers + ingest(); security-sensitive)
- **Status:** built, not applied (main session applies 034, then runs both SQL checks)
- **Depends on:** none
- **Can run in parallel with:** 442 (design; touches only docs/design/)

## Goal
Add `transactions.reviewed`. A reviewed transaction is locked in the database: no change to the row or its attached data until the owner marks it not reviewed. The migration marks every transaction dated before 2026-12-07 as reviewed.

## Context (read only these)
- docs/ARCHITECTURE.md → Data model (004, 011, 020, 024, 028, 031, 032), Security (owner write rights, `transactions_guard`)
- Latest bodies to start from (never edit applied files): `transactions_guard` (last redefined in 024..031, find with `grep -n "function public.transactions_guard" supabase/migrations/*.sql`), `ingest()` (031: `on conflict (id) do update set fee_egp`), `set_fx_rates` (011: `update public.transactions t set fx_rate`), `delete_statement_batch` (016), `merge_merchants` (031, `app.merging`), `transactions_sub_link` + `subscription_links_relink` (028/031, `app.sub_relinking`), `v_transactions` (latest is 032)
- supabase/tests/rls_check.sql, supabase/tests/views_check.sql
- mcp-server/server.py `call_tool` (errors: `SupaError` text, first 300 chars, returned with `isError`)

## Design decisions (planner defaults; the manager confirms with the owner if any is wrong)
- Column: `reviewed boolean not null default false`. No timestamp (YAGNI).
- Backfill: `reviewed = true` where `(occurred_at at time zone 'Africa/Cairo')::date < date '2026-12-07'`. Run it before the lock trigger exists, and make sure no other trigger rewrites columns during the backfill (guard, sub_link): only `reviewed` may change. Report the row count in Result (count only, no data).
- Lock rule on `transactions` (one trigger function; must run after `transactions_guard` and `transactions_sub_link`, or those skip reviewed rows, so nothing rewrites NEW after the check):
  - UPDATE with OLD.reviewed and NEW.reviewed: raise if any other column changed.
  - UPDATE reviewed true → false: allowed only when no other column changes in the same statement.
  - UPDATE false → true: allowed (with or without other changes).
  - DELETE of a reviewed row: raise (covers manual delete and `delete_statement_batch`; a batch with any reviewed row fails as a whole).
  - Compare columns without listing them by hand where possible (e.g. `to_jsonb(NEW) - 'reviewed'` vs OLD), excluding generated columns (`amount_egp`, `sms_id`), which are not computed in BEFORE triggers. Check this on the live Postgres version.
- Attached data: `transaction_tags` insert/delete raises when the parent transaction is reviewed. (Other per-row data is columns on `transactions`: `category_override`, `note`, `worth_it`, `fx_rate`/`fx_source`, `subscription_link_id`/`_source`, kind/account/description/`hidden`, manual-row fields.)
- Sync paths skip, never raise: `ingest()` re-ingest `do update` gets `where not transactions.reviewed`; `set_fx_rates` updates only `not reviewed` rows; `subscription_links_relink` / `sub_link_rule` auto relinks skip reviewed rows. Risk to report: a reviewed USD row with no rate stays pending (out of totals) until unmarked.
- Exceptions (merchant-level operations, not edits of one transaction): `merge_merchants` may still change `merchant_id` on reviewed rows while `app.merging` is on; deleting a subscription link may still set `subscription_link_id` to null on reviewed rows (FK `on delete set null`). Find a safe way to tell this case apart (no client-settable flag). If it cannot be done safely, block the link delete instead and say so in Result.
- Error text (it reaches the web and the MCP server verbatim): short, English, e.g. `transaction is reviewed: mark it not reviewed first`, with a fixed SQLSTATE or `hint` the web can match. Put the exact code/message in Result for task 443.
- Grants: `grant update (reviewed) on public.transactions to authenticated`. Nothing for `anon`. RLS policies unchanged.
- `v_transactions`: append `reviewed` as the last column (same body as 032 otherwise; keep `security_invoker`, revokes).

## Acceptance criteria
- [ ] New file `supabase/migrations/034_transaction_reviewed.sql` with a header explaining every rule above; no applied migration edited.
- [ ] Applied with Supabase MCP `apply_migration` to project samakrgrdarewmzlondm (if the executor has no MCP tool, say so in Result: the main session applies it before any web task is pushed). Before applying, compare the live bodies of every redefined function/view with the repo version.
- [ ] `rls_check.sql` gets a section (inside a rolled-back transaction, made-up ids) proving: owner can mark reviewed and unmark; on a reviewed row, update of `category_override`, `note`, `worth_it`, `fx_rate`, `subscription_link_id`, `hidden`, a manual row's amount, and delete of a manual row all fail; `transaction_tags` insert and delete fail; unmark together with another change fails; after unmark, edits work again; `anon` has no privilege on `reviewed`.
- [ ] `rls_check.sql` or `views_check.sql` proves: `ingest()` re-ingest of a reviewed row changes nothing (fee stays); `set_fx_rates` leaves a reviewed row unchanged; `delete_statement_batch` with a reviewed row fails; `merge_merchants` still works with reviewed rows; `v_transactions.reviewed` exists and matches the table.
- [ ] Both SQL files pass in full on the live project after applying; existing checks unchanged and still passing.
- [ ] MCP server: confirm in Result that `tag_transaction`, `untag_transaction`, `set_worth_it`, `set_rate`, `edit_manual_transaction`, `delete`/`undo_statement_import`, `set_transaction_subscription` return the DB message as `isError` (no code change expected; add one `mcp-server/tests` test only if a tool swallows or mangles the error).
- [ ] docs/ARCHITECTURE.md: a 034 line in Data model, owner rights in Security, schema list, one Decisions line.
- [ ] `python3 -I -m unittest discover mac-sync/tests` and mcp-server tests still pass.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Out of scope
- Any web code (443-445). Merchant-level changes (merchant category, rules, category/account/range tags) still change how a reviewed row is shown; they are not row edits.
- Bulk mark-reviewed RPC (owner wants one at a time).

## Result
Files:
- `supabase/migrations/034_transaction_reviewed.sql` (new). Redefines `ingest()` (031 body + `and not public.transactions.reviewed` on the re-ingest `do update`), `subscription_links_relink()` (028 body; after-insert/update relink adds `and not x.reviewed`; before-delete sets a reviewed row's link to null instead of re-running the rule) and `v_transactions` (032 body + `t.reviewed` appended). Both copies were diffed against the repo files: one changed line each. New: `transactions_reviewed_lock()` + trigger `transactions_z_reviewed_lock` (before update or delete; the `z` makes it fire after `transactions_guard` and `transactions_sub_link`), `transaction_tags_reviewed_lock()` + trigger (before insert or delete), `grant update (reviewed) ... to authenticated`.
- `supabase/tests/rls_check.sql`: harness expect `locked` (P0001 + message prefix); section I3 (32 checks, skipped until the column exists) covering every criterion; made-up ids `zztest-rv-*`, `ZZTEST SHOP R1..R3`, batch `...0000000000c1`.
- `docs/ARCHITECTURE.md`: schema list, 034 line, Security owner rights, one Decisions line.

Error contract for task 443: SQLSTATE `P0001`, message `transaction is reviewed: mark it not reviewed first`, hint `transaction_reviewed` (PostgREST JSON: `code`, `message`, `hint`). Match on the hint.

Exceptions (owner decisions) are allowed only when `current_user` is not `anon`/`authenticated`, i.e. inside a security-definer function (or the FK action): merge (`app.merging`: merchant_id + link columns), relink/link delete (`app.sub_relinking` or new link null: link columns), missing-rate fill (old `fx_rate` null: `fx_rate`, `fx_source`, `bank_values`). The owner filling a missing rate by hand on a reviewed row is locked (tested).

Backfill: runs with `transactions_guard` and `transactions_sub_link` disabled, so only `reviewed` changes. Row count: not known yet (executor had no Supabase MCP; main session: report `select count(*) from transactions where reviewed` after applying).

Checked: mac-sync tests (41) and mcp-server tests (58) pass. No local Postgres, so the SQL has not been executed yet. MCP server: `tag_transaction`, `untag_transaction`, `set_worth_it`, `edit_manual_transaction`, `undo_statement_import` (rpc `delete_statement_batch`) and `set_transaction_subscription` raise `SupaError` carrying PostgREST's `message` and return it via `call_tool` as `isError` (first 300 chars); `set_transaction_subscription` only rewrites errors containing `by hand`, which this message does not. `set_rate` writes `fx_rates` (monthly), not transaction rows, so it is not locked. There is no MCP tool that deletes a single transaction. No MCP code change.

Not done here / for later: views_check.sql does not embed 034 (rls_check covers the view). A reviewed foreign row the sync cannot rate stays pending until unmarked.

## Owner decisions (2026-12-07, override the defaults above where they differ)
- Merchant merge: still updates merchant_id on reviewed rows (allowed).
- Subscription link delete: still clears the link on reviewed rows (allowed).
- USD rate: sync / set_fx_rates MAY fill a rate that is currently NULL on a reviewed row. Nothing else changes on that row. (This overrides the "skip" default.)
- Statement batch delete: fails as a whole if any row in the batch is reviewed.
- Backfill: every transaction dated before 2026-12-07 (Cairo) is marked reviewed.

- Applied to Supabase by the main session on 2026-12-07 (apply_migration 034_transaction_reviewed). Live ingest matched 031 and relink matched 028 (one comment differs) before applying; only BEFORE triggers were transactions_guard and transactions_sub_link.
- Backfill: 5141 rows reviewed, 3 left unreviewed.
- rls_check section I3 run live alone (setup + harness + I3, rolled back): 32 of 32 PASS. Full rls_check.sql and views_check.sql not run here: too big for execute_sql (same as 028-030); owner runs them.
