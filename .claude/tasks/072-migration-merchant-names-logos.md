# 072 — Migration 010: merchant app domain, logo and token-gated logo RPCs

- **Role:** executor
- **Complexity:** complex   → model: opus (grants, RLS, security-definer RPCs and the sync token)
- **Status:** done (written, not applied)
- **Depends on:** none to write it (applying waits for 057 and 074, see 076)
- **Can run in parallel with:** 071, 053–070 (new file only)

## Goal
Write NEW file `supabase/migrations/010_merchant_names_logos.sql`. Do NOT apply it (076 does). It lets the owner name a merchant and set its app domain, and lets the Mac sync store a small raster logo per merchant. User data lives on `merchants`, never on `subscriptions` (ingest deletes and rebuilds subscriptions every sync).

## Context (read only these)
- supabase/migrations/001_schema.sql L28-35 (merchants), L88-106 (`merchants_categorise` BEFORE INSERT OR UPDATE trigger)
- supabase/migrations/003_owner_rls.sql L34-54 (merchants grants: select + `update (category_id)`; `owner_update` policy is just `is_owner()`)
- supabase/migrations/007_fx_sync_rpcs.sql (RPC house style: `set search_path = ''`, schema-qualified names, fail-closed token, batch cap)
- supabase/migrations/008_token_fail_closed.sql (`ingest()` merchants insert is `on conflict (id) do nothing`, so it never overwrites `display_name`)

## Acceptance criteria
- [ ] Columns on `public.merchants`: `app_domain text`, `logo_data text`, `logo_checked_at timestamptz`, all nullable; existing rows unchanged.
- [ ] Named check constraints (table checks, so they bind every writer, not only the web):
  - `display_name`: null, or `char_length(btrim(display_name)) between 1 and 80`, `display_name = btrim(display_name)` and no control characters (`!~ '[[:cntrl:]]'`). Before adding, the executor checks live max length of existing `display_name` (read-only `execute_sql`) and confirms all rows pass; if any do not, say so in Result and stop (no `not valid`).
  - `app_domain`: null, or lowercase hostname `^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$` with `char_length <= 253`. No scheme, path, port, user-info, IP literal, trailing dot or newline.
  - `logo_data`: null, or `^data:image/(png|x-icon|gif|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$` and `char_length <= 28000` (about 20 KB raw). SVG is not allowed (it can carry script).
- [ ] Trigger `merchants_logo_reset` BEFORE UPDATE OF app_domain: when `new.app_domain is distinct from old.app_domain`, set `logo_data` and `logo_checked_at` to null. Function `security invoker`, `set search_path = ''`, execute revoked from public, anon, authenticated. Header notes it coexists with `merchants_categorise` (that one only reacts to category changes).
- [ ] Grant: `grant update (display_name, app_domain) on public.merchants to authenticated;` (adds to the existing `category_id` grant; nothing else). No grant on `logo_data`/`logo_checked_at` to anyone. Nothing to anon. The existing `owner_update` policy stays; confirm in Result it covers the new columns.
- [ ] RPC `public.merchant_logo_todo(token text) returns table (merchant_id text, app_domain text)`: security definer, `set search_path = ''`, fail-closed token check in the exact form of 007/008, returns at most 100 rows where `app_domain is not null and logo_data is null and (logo_checked_at is null or logo_checked_at < now() - interval '30 days')`. Returns only id and domain.
- [ ] RPC `public.set_merchant_logos(p jsonb) returns jsonb`: same definer/search_path/token form; `p = {token, logos: [{merchant_id, app_domain, logo_data|null}]}`, raise if more than 100 entries. Per entry it updates only `logo_data` and `logo_checked_at = now()` and only where `id = merchant_id and app_domain = <given domain>` (so a domain changed during the fetch is not overwritten). `logo_data` null = "tried, nothing usable" (stops refetch for 30 days). Entries whose logo fails the pattern/length are skipped and counted, not stored and not raising. Returns `{saved, empty, skipped}`.
- [ ] Both RPCs: `revoke all ... from public, authenticated; grant execute ... to anon;`. `ingest()` and `merchant_categories()` are not redefined.
- [ ] Header comment: what is stored, that the domain is the only thing sent to the icon service (from the Mac), why SVG is excluded, that the browser shows the logo as `<img>` from `data:` so the CSP (`img-src 'self' data:`) is unchanged, and "not applied; applied by task 076 after 009".
- [ ] `git diff --stat supabase/migrations` shows only the new file. No real merchant names, SMS text or amounts in comments.

## Out of scope
- Tests (073), applying (076), sync (075), web (077–079).

## Result
- **Files:** new `supabase/migrations/010_merchant_names_logos.sql` only. `git status supabase/migrations` shows only 009 (untracked, pre-existing) and 010 new.
- **Contents:** 3 nullable columns; named checks `merchants_display_name_check`, `merchants_app_domain_check`, `merchants_logo_data_check`; trigger `merchants_logo_reset` (BEFORE UPDATE OF app_domain, security invoker, `search_path = ''`, execute revoked from public/anon/authenticated); `grant update (display_name, app_domain)` to authenticated; RPCs `merchant_logo_todo(text)` and `set_merchant_logos(jsonb)` (security definer, `search_path = ''`, fail-closed token in the 007/008 form, cap 100, revoke public/authenticated, grant anon). `ingest()` / `merchant_categories()` untouched.
- **Policy:** 003 `owner_update` on merchants has no column list (`using/with check is_owner()`), so it covers the new columns; column grants decide what is writable.
- **set_merchant_logos counting:** malformed entries, bad logos, and entries matching no row (unknown id or domain changed mid-fetch) count as `skipped`.
- **Checks:** no Postgres available (no psql, Docker daemon down), so no SQL parse/run. Text review against 007/008 style; domain and logo regexes sanity-checked with made-up samples in Python (accept/reject cases incl. scheme, port, IP, trailing dot, newline, svg).
- **NOT DONE: live `display_name` check.** No Supabase MCP / `execute_sql` in this session. Task 076 must run read-only, before applying: `select max(char_length(display_name)), count(*) filter (where not (display_name is null or (char_length(btrim(display_name)) between 1 and 80 and display_name = btrim(display_name) and display_name !~ '[[:cntrl:]]'))) from public.merchants;` If the count is not 0, the `alter table ... add constraint` fails (no `not valid` used) and 010 must not be applied as is.
- **Risk for 075/076 (not fixed, out of scope):** `ingest()` inserts `display_name = merchant_id`. A future merchant id over 80 chars or with a control char would now make the whole ingest chunk fail on `merchants_display_name_check`. `norm()` in mac-sync trims and collapses whitespace but does not cap length. Consider capping/cleaning the id in sync, or having ingest insert a null/truncated display_name.
