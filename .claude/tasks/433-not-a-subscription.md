# 433 — Mark a merchant as "not a subscription"

- **Role:** executor
- **Complexity:** complex   → model: opus (migration + grants + two features)
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
The Mac sync rebuilds the `subscriptions` table from SMS every run (`mac-sync/sync.py subscriptions()` → `ingest`), so a merchant with repeated charges becomes a subscription even when it is not one (owner example: a prepaid broadband top-up merchant, category bills). Deleting the row does not stick. Owner chose: a "Not a subscription" action on the subscription row (with Undo) AND a "Can be a subscription" switch in the merchant edit dialog to reverse it.

## Context (read only these)
- docs/ARCHITECTURE.md (layers, decisions), CLAUDE.md (one component per UI element, migrations, grants are security-sensitive)
- supabase/migrations/ (latest numbers; how merchants columns are granted to authenticated, e.g. category/rename grants), supabase/tests/rls_check.sql
- web/src/services/subscriptionsData.ts, subLinksCalc.ts; features/subscriptions/* (row actions, Undo pattern already used elsewhere, e.g. delete with Undo backup)
- web/src/features/merchants/MerchantEditDialog.tsx + hooks.ts (save keys)
- Every consumer of the `subscriptions` table: web (overview "Subscriptions and instalments" KPI, soon/pay cards, report), mcp-server (list_subscription_links etc.), mac-sync/analyze.py report. Use `graphify query` to find them.

## Acceptance criteria
- [ ] New migration `supabase/migrations/NNN_merchant_not_subscription.sql`: `merchants.not_subscription boolean not null default false`; authenticated may update only this column (column grant, same pattern as other owner-editable merchant columns); RLS unchanged. rls_check.sql (or views_check.sql) gets a check for the grant. Applied with Supabase MCP `apply_migration` to project samakrgrdarewmzlondm.
- [ ] Subscriptions flagged this way disappear everywhere the app shows or sums subscriptions (list, overview KPI, soon/pay cards, any totals), via one shared filter in a service (no copies). The sync may keep writing the row; ingest() is NOT changed.
- [ ] Subscription row: a "Not a subscription" action (EN + AR strings) sets the flag, the row leaves the list, and a snackbar offers Undo that clears the flag. Mutation invalidates only the affected keys (subscriptions + merchants), tested.
- [ ] Merchant edit dialog: a switch "Can be a subscription" (on = default); saving off sets the flag, on clears it. Uses the shared Switch component.
- [ ] A subscription link (subscription_links) the owner made by hand is not hidden by the flag, OR the action is not offered for linked rows; pick one, state it in Result.
- [ ] mcp-server and mac-sync/analyze.py: if they list subscriptions, skip flagged merchants too (read-only change), with a Python test each. No secrets added.
- [ ] Unit tests (AAA, one expect, no waits) for the filter, the mutation keys and both UI actions; one e2e: mark not-a-subscription → row gone → Undo → row back.
- [ ] Pass: typecheck, lint, test, build, e2e in web/; python unittests for mac-sync and mcp-server.
- [ ] After it works, set the flag for the merchant the owner named, `WE-FBB-PRE`, with one UPDATE via Supabase MCP and say so in Result (no other data changes).
- [ ] docs/ARCHITECTURE.md gets one line under decisions. Task file Status/Result updated; one WORKLOG entry.

## Result
- **Migration** `supabase/migrations/033_merchant_not_subscription.sql`: `merchants.not_subscription boolean not null default false`, `grant update (not_subscription) on public.merchants to authenticated`, `v_merchants` = 024 body + `not_subscription` appended. RLS and `ingest()` unchanged. `supabase/tests/rls_check.sql` section I2: owner update allowed, authenticated has the column UPDATE privilege, anon has none (skipped until 033 is live).
- **NOT APPLIED**: the executor had no Supabase MCP tool. The main session must run `apply_migration` (033) on samakrgrdarewmzlondm **before pushing**: the web now reads `subscriptions?select=*,merchants!subscriptions_merchant_id_fkey(not_subscription)` and fails without the column. Then run rls_check.sql, then the one UPDATE: `update public.merchants set not_subscription = true where id = 'WE-FBB-PRE';` (check the id exists first).
- **Filter**: `shownSubscriptions` (web/src/services/subLinksCalc.ts) used by `fetchSubscriptions` (subscriptionsData.ts), the only read of `subscriptions`: list, pay/soon cards, watch cards, overview forecast/KPI and Review missing cards all go through it.
- **Links choice**: `subscription_links` are never hidden by the flag, AND the action is not offered on linked rows (a hidden linked row would come back as a link row).
- **Row action**: eye-off `IconActionButton` "Not a subscription: {n}" (EN+AR) in SubscriptionRow; snackbar "{n} is no longer a subscription" with Undo (clears the flag). Keys `NOT_SUB_KEYS` = merchants, subscriptions, review/missing (review/missing added because its cards read subscriptions).
- **Merchant dialog**: shared `Switch` "Can be a subscription" (EN+AR); the flag is sent only when changed (a plain rename never writes it); save uses the existing RENAME_KEYS.
- **mcp-server / analyze.py**: neither reads the `subscriptions` table (MCP only lists `subscription_links`; analyze.py detects locally from chat.db with no network), so no change and no new Python test.
- Other files: web/src/types/database.ts, services/merchantsData.ts, merchantsCalc.ts (EditPatch), features/merchants/{hooks,useEditForm,MerchantEditDialog}.tsx, i18n/{merchants,subscriptions}.ts, services/builtinIcons.ts (eye-off), docs/ARCHITECTURE.md decision line.
- **Tests**: subLinksCalc.test (filter x3), merchants/hooks.test + mutationInvalidation.test (keys), SubscriptionRow.test (action, Undo, not on linked), MerchantEditDialog.test (off sets, on clears, rename leaves it), e2e/subscriptions-not-sub.spec.ts. typecheck, lint, test (1518), build, e2e (202) pass; mac-sync (41) and mcp-server (58) unittests pass.
- Noted, not fixed: `merge_merchants` does not carry the flag from merged merchants to the kept one.

### Review (reviewer, 2026-12-06)
Verdict: Approved. No critical, no major.
- Security: grant is one column (`update (not_subscription)`) to authenticated only, RLS unchanged, view keeps revoke from public/anon, no secrets, ingest() untouched. OK.
- Filter: only one `from('subscriptions')` read in web (`subscriptionsData.ts:12`); all consumers (subscriptions hooks, overview forecastHook, reviewMissingData) use `fetchSubscriptions`. mcp-server has no subscriptions-table tool. OK.
- Undo/invalidation: `mutateAsync` after unmount is right; NOT_SUB_KEYS = merchants, subscriptions, review.missing. Linked rows: action not offered; links table never filtered. Dialog patch adds the flag only when changed. Switch is the shared `components/Switch`. i18n EN+AR present. Tests AAA, one expect, no time waits, made-up data.
- Minor 1: `mac-sync/analyze.py` local report (detect_subscriptions) still lists flagged merchants (it never reads the DB). Either accept or note in the task.
- Minor 2: `033_merchant_not_subscription.sql:5` header says the filter is in `subscriptionsData.ts`; the logic lives in `subLinksCalc.ts` `shownSubscriptions` (called from subscriptionsData.ts). Wording only; the migration is applied, so leave it and fix in docs if wanted.
- Minor 3: a flagged merchant that is also linked via a detected row (switch in the dialog, not the row action) hides the detected row; the link then shows as an orphan. Acceptable, matches "links never hidden".
- Minor 4: `merge_merchants` does not carry `not_subscription` from merged merchants to `keep`; a later merge of a flagged merchant into an unflagged one resurfaces it. Edge case, out of scope.
- Main: applied 033 via Supabase MCP (live view body matched 024 first); verified authenticated UPDATE on the column, anon 0 privileges, anon no select on v_merchants; set WE-FBB-PRE not_subscription = true (only data change). Full rls_check.sql not run. Follow-ups: analyze.py report still lists flagged merchants; merge does not carry the flag.
