# 016 — Migration 005: category look (EN/AR, icon, colour, disabled), tags, category tags

- **Role:** executor
- **Complexity:** complex   → model: opus (RLS, grants, new RPC)
- **Status:** done (written, not applied)
- **Depends on:** 015 (needs its `v_transactions` shape)
- **Can run in parallel with:** 017, 043, 045, 023, 024, 047 (different files)

## Goal
Write `supabase/migrations/005_categories_tags.sql`: owner-editable categories with Arabic name, icon, colour and a disabled flag; tags; hand-added tags on transactions; tags on categories with past/future rules; tag arrays on `v_transactions`. No delete on categories or tags. Do not apply it.

## Context (read only these)
- `supabase/migrations/001_schema.sql`, `003_owner_rls.sql`, `004_cash_usd.sql` (from 015)
- `mac-sync/sync.py` → the `CATEGORIES` seed list only (ids, names, types)
- `docs/design/dashboard/DESIGN.md` → "Settings (014)", "Categories and tags in the product (014)", "Data and token changes needed" items 11–15
- `docs/design/dashboard/prototype.html` → the `ICONS` constant only (line ~273)

## Design (decided by planner)
**categories**
- Keep `name` as the English name. Do not rename it to `name_en`: `ingest()`'s seed path and `v_spending` use `name`, and `ingest()` stays unchanged.
- Add `name_ar text` (nullable at the column level, so the old seed path still works; the insert/update policies require it).
- Add `icon text not null default 'card' check (icon in ('utensils','cart','car','zap','heart','bag','sub','terminal','calendar','gift','home','plane','book','coffee','phone','card'))`.
- Add `color smallint check (color between 0 and 9)`. Null means grey, for system categories. It is an index into `--pal-1..10`, not a hex.
- Add `disabled boolean not null default false`.
- Set `type` default to `'expense'`. Set `id` default to `gen_random_uuid()::text`.
- Backfill every seed id from `sync.py`: `name_ar` (your Arabic; flag it for a native reader in Result), `icon`, and `color` (spread 0–9 over expense/installment categories; null for `uncategorised`, `cash`, transfer and income types). Use the ids only. Never select real rows.
- Budgets are editable (user decision 2026-11-28; per category, EGP): add `check (monthly_budget_egp is null or monthly_budget_egp > 0)`. Null = no budget.
- Grants: `insert (name, name_ar, icon, color, monthly_budget_egp)`, `update (name, name_ar, icon, color, disabled, monthly_budget_egp)`. No delete. No grant on `type` or `id`.
- Policies: `owner_insert` with check owner and `type = 'expense'` and both names non-blank and 40 chars or fewer and `color is not null`. `owner_update` using and with check owner and `type in ('expense','installment') and id <> 'uncategorised'` (system categories stay fixed), with the same name checks.

**tags** `(id text pk default gen_random_uuid()::text, name text not null, name_ar text not null, color smallint not null check 0..9, disabled boolean not null default false, created_at timestamptz not null default now())`, non-blank and max-40 checks on both names. Grants: select, `insert (name, name_ar, color)`, `update (name, name_ar, color, disabled)`. Owner select/insert/update policies. No delete.

**transaction_tags** `(transaction_id text references transactions(id) on delete cascade, tag_id text references tags(id), created_at timestamptz default now(), primary key (transaction_id, tag_id))`: tags added by hand, many per transaction (user confirmed 2026-11-28). Grants: select, insert, delete. Policies: select; insert with check owner and the tag is not disabled; delete owner. (Untagging is allowed; deleting a tag is not.)

**category_tags** `(id bigint identity pk, category_id text not null references categories(id), tag_id text not null references tags(id), since date, until date, check (since is null or until is null or since <= until))`. Dates are Cairo dates. Grants: select, insert, `update (until)`, delete; owner policies for each.
- RPC `public.set_category_tag(p_category text, p_tag text, p_add boolean, p_past boolean) returns void`, `language plpgsql security invoker set search_path = ''`, so RLS still applies. Execute is granted to authenticated only. `today` = `(now() at time zone 'Africa/Cairo')::date`.
  - add + past: delete that pair's rows, insert (null, null)
  - add + future only: if an open row (`until is null`) exists, do nothing; else insert (today, null)
  - remove + past: delete that pair's rows
  - remove + future only: set `until = today` on open rows, then delete rows where `since >= today`
  - It raises if the tag is disabled and `p_add`.

**v_transactions** `create or replace` adding two columns at the end (no drop needed):
- `tag_ids text[] not null` (via coalesce `'{}'`): distinct hand-added tags plus inherited ones
- `inherited_tag_ids text[]`: tags from `category_tags` for the row's current `category_id` where `(since is null or cairo_date >= since) and (until is null or cairo_date < until)`, minus the hand-added ones (hand-added wins)
- Nothing is copied onto transactions, so recategorising moves inherited tags.

## Acceptance criteria
- [ ] New file `supabase/migrations/005_categories_tags.sql`; 001–004 unchanged.
- [ ] The owner can set and clear `monthly_budget_egp` on expense/installment categories only; 0 or a negative value fails.
- [ ] No delete grant or policy on `categories` or `tags`; `transaction_tags` and `category_tags` can be deleted by the owner only.
- [ ] `ingest()` is not redefined. Its seed insert `(id, name, type)` would still succeed on an empty `categories` table (reason it through and write the reasoning in Result).
- [ ] Every new table has RLS on, explicit grants, owner-only policies, and nothing for anon.
- [ ] `set_category_tag` is security invoker with `search_path = ''` and fully qualified names; execute not granted to anon or public.
- [ ] Made-up / seed ids only; no real merchants or amounts.
- [ ] Not applied (same rolled-back self-run rule as 015).

## Out of scope
- Bulk tagging, spend by tag, per-transaction "hide inherited tag" (user said no). Web code. Tests (018, 019).

## Result
**File:** `supabase/migrations/005_categories_tags.sql` (new). 001-004 and 008 untouched (git shows no change to them). Not applied; no live DB calls; no local Postgres available (no psql, Docker daemon off), so the SQL was checked by reading only.

**Criteria**
- New file, 001-004 unchanged: pass.
- Budget set/clear on expense/installment only, 0 or negative fails: pass by reasoning. `update (monthly_budget_egp)` is granted; `owner_update` USING/CHECK limits rows to `type in ('expense','installment') and id <> 'uncategorised'`; table check `categories_budget_positive` rejects <= 0, null allowed. Needs live check in 018/021.
- No delete on categories/tags; owner-only delete on transaction_tags/category_tags: pass (no delete grant or policy on the first two; `owner_delete` on the last two).
- ingest() not redefined, seed insert still works: pass by reasoning. ingest() inserts `(id, name, type)`. New columns: `name_ar` nullable, `icon` default 'card' (in the check list), `color` nullable (check passes on null), `disabled` default false, budget null passes the check. ingest() is security definer owned by postgres and RLS is not forced (003), so the new insert policies do not apply to it. The 008 token check is not touched.
- New tables RLS on, explicit grants, owner-only policies, nothing for anon: pass (003's default privileges revoke from anon; nothing granted to anon here).
- set_category_tag security invoker, `search_path = ''`, qualified names, execute revoked from public and anon, granted to authenticated: pass.
- Seed ids only: pass (backfill joins on literal ids from sync.py; no rows selected).
- Not applied: pass.

**Choices not in the task**
- Insert grants on transaction_tags and category_tags are column lists (`transaction_id, tag_id` / `category_id, tag_id, since, until`), so `created_at`/`id` cannot be set by the client.
- `inherited_tag_ids` is also coalesced to `'{}'` (never null), like `tag_ids`. Both arrays are sorted.
- set_category_tag raises if `p_add` or `p_past` is null. It does not check that the category is enabled.
- category_tags insert policy is owner only; the disabled-tag check lives in the RPC (transaction_tags insert checks it in the policy, as specified).
- v_transactions computes `category_id` in a `cross join lateral` so the tag subquery can use it; output column names, types and order before the two new columns are the same as 004.
- Added `create index on category_tags (category_id)` for the view lookup.
- Icons/colours: prototype values where the prototype has the category (food, groceries, transport, bills, health, shopping, subscriptions, dev_tools, installments, gifts); the rest picked by me. System and non-expense categories get icon 'card' and colour null ('tag' is not in the icon check list, so uncategorised gets 'card').
- Arabic names are mine: **needs a native reader** before release.

**Risks / needs live check in 018/021**
- `categories_budget_positive` fails the migration if a live row already has a budget <= 0.
- Live categories not in the sync.py seed list keep `name_ar` null and cannot be edited through `owner_update` until name_ar is set.
- On a fresh database, categories seeded by ingest() after this migration get no name_ar/icon/colour (backfill only touches rows that exist when 005 runs).
- `create or replace view v_transactions` with dependents (v_spending uses `v.*`) is expected to work because columns are only appended; confirm on apply. Existing grants on the view are kept by replace.
- Identity sequence of category_tags: relies on identity columns not needing a sequence grant (same as `rules` in 003).
