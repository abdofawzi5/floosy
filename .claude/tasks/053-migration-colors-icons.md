# 053 — Migration 009: color_hex on categories and tags; open up categories.icon

- **Role:** executor
- **Complexity:** complex   → model: opus (grants and policies: RLS-related, never below sonnet)
- **Status:** todo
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
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
