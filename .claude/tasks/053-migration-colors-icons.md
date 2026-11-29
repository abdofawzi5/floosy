# 053 — Migration 009: color_hex on categories and tags; open up categories.icon

- **Role:** executor
- **Complexity:** complex   → model: opus (grants and policies: RLS-related, never below sonnet)
- **Status:** done (not applied; 057 applies)
- **Depends on:** none
- **Can run in parallel with:** 052, 054, 060, 061 (different files)

## Goal
Add `color_hex` to categories and tags in a NEW file supabase/migrations/009_custom_colors_icons.sql. Do NOT apply it (see 057). Feature (agreed with user 2026-11-29): custom colours for categories and tags. 10 presets (smallint color 0..9 -> --pal-N) stay as quick picks; an 11th "Custom" option adds color_hex text (#RRGGBB). Second feature (same day): a wide icon library for categories (Lucide, vendored, lazy-loaded) with a searchable pop-up picker replacing the 16 radios. The migration also lets `categories.icon` hold any Lucide icon name.

## Context (read only these)
- supabase/migrations/005_categories_tags.sql (lines ~20, 62, 91-96, 105-120: color columns, column grants, owner_insert/owner_update policies). Never edit it.
- supabase/migrations/008_token_fail_closed.sql for house style

## Acceptance criteria
- [ ] `009_custom_colors_icons.sql` adds `color_hex text check (color_hex ~ '^#[0-9A-Fa-f]{6}$')`, nullable, to categories and tags; existing rows unchanged (null).
- [ ] Decision recorded in the file header comment: `color` stays required as the fallback preset (categories.owner_insert keeps `color is not null`, tags.color stays not null). A custom row stores color_hex plus a preset index in color; the web sends it. So **no policy change** is needed. Executor re-checks 005 and confirms; if a policy blocks a custom save, change it in 009 with drop/create policy.
- [ ] Grants: `grant insert (..., color_hex)` and `grant update (..., color_hex)` on both tables to authenticated, listing the full column sets from 005 (column grants replace, not add, only if re-granted fully: verify and keep the old columns). No grant to anon.
- [ ] Views or functions that select categories/tags colour are checked; list any that need color_hex (e.g. views the web reads) and extend them in 009 if so, keeping security_invoker/grants as they are.
- [ ] File not applied; header says so. Existing migrations untouched (`git diff supabase/migrations` shows only the new file).
- [ ] Icon: drops the inline check on `categories.icon` from 005 (look up its real name in pg_constraint; do not guess `categories_icon_check`) and adds a named check `icon ~ '^[a-z0-9-]{1,48}$'` (lowercase letters, digits, hyphen; case, length, newline and trailing-character safe). Default `'card'` and `not null` stay. All 16 existing names (utensils, cart, car, zap, heart, bag, sub, terminal, calendar, gift, home, plane, book, coffee, phone, card) already satisfy it, so existing rows are unchanged. The DB does not know which names exist in Lucide; the web falls back to the tag icon for unknown names (document this in the header).
- [ ] Grants for `icon` are already in 005 (insert and update on categories); confirm and change nothing. Check that no view, function or `ingest()` lists the 16 names; list any found.
- [ ] Never real SMS text or amounts in comments.

## Out of scope
- Applying (057), tests (055), web (054, 058).

## Result
- Added `supabase/migrations/009_custom_colors_icons.sql` (new file only; no existing migration edited).
- color_hex: nullable text with `^#[0-9A-Fa-f]{6}$` check on categories and tags. No policy change: re-checked 005, owner_insert/owner_update never mention color_hex; `color is not null` (categories insert) and tags.color not null stay, the web sends a preset index with a custom hex.
- Icon: 005's inline check is dropped by a DO block that finds the check constraint on categories whose conkey is exactly the icon column (no guessed name; raises unless exactly one). Adds `categories_icon_format check (icon ~ '^[a-z0-9-]{1,48}$')`. Postgres ARE `$` is end-of-string only by default, so a trailing newline fails. Default 'card' and not null unchanged; the 16 old names all match.
- Grants: Postgres column grants are additive; 009 repeats the full 005 column sets plus color_hex for insert/update on both tables. icon grants confirmed in 005, unchanged. Nothing for anon.
- Views/functions: v_spending reads only categories.name/type; no view, function, ingest() or merchant_categories() selects colour or lists the 16 icon names. No view change.
- Found: `supabase/tests/views_check.sql` (~L295) and `supabase/tests/rls_check.sql` (~L301) replay 005's 16-name icon list; they need 009 replayed after 005 when tests are updated (task 055).
- Checked: SQL text review only (no DB, not applied); `git status` shows only the new migration under supabase/migrations.
