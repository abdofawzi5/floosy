-- 009: custom colours for categories and tags; categories.icon can hold any Lucide icon name.
-- NOT APPLIED by the task that wrote it (053). Task 057 applies it.
--
-- What changes and why:
--   * categories.color_hex and tags.color_hex: nullable text '#RRGGBB'. Existing rows stay null.
--   * Decision: `color` (smallint preset 0..9 -> --pal-N) stays required as the fallback preset.
--     categories.owner_insert keeps `color is not null` and tags.color stays not null.
--     A custom row stores color_hex plus a preset index in color; the web sends both.
--     So no policy changes: 005's owner_insert/owner_update on both tables never mention color_hex.
--   * categories.icon: the 16-name check from 005 is dropped and replaced by a named format check
--     (lowercase letters, digits, hyphen, 1..48 chars). Default 'card' and not null stay.
--     All 16 old names pass it, so existing rows are unchanged. The DB does not know which names
--     exist in Lucide; the web falls back to the tag icon for an unknown name.
--   * Grants: column grants add to what 005 granted; the full 005 column lists are repeated here
--     anyway so each statement shows the whole set. icon grants are unchanged (already in 005).
--     Nothing for anon.
--   * Views: none select categories/tags colour or icon (v_spending reads only name and type;
--     the web reads the tables directly under 003/005 select grants), so no view changes.
-- ingest() and merchant_categories() are not changed; neither lists icon names.

-- ---------- colour ----------
alter table categories add column color_hex text check (color_hex ~ '^#[0-9A-Fa-f]{6}$');
alter table tags       add column color_hex text check (color_hex ~ '^#[0-9A-Fa-f]{6}$');

-- ---------- icon: drop 005's inline check by lookup (its name was generated, not chosen) ----------
do $$
declare r record; n int := 0;
begin
  for r in
    select con.conname
    from pg_constraint con
    join pg_attribute a on a.attrelid = con.conrelid and a.attname = 'icon'
    where con.conrelid = 'public.categories'::regclass
      and con.contype = 'c'
      and con.conkey = array[a.attnum]
  loop
    execute format('alter table public.categories drop constraint %I', r.conname);
    n := n + 1;
  end loop;
  if n <> 1 then
    raise exception 'expected one icon check on categories, found %', n;
  end if;
end $$;

-- Postgres regex: $ is end of string only (not newline-sensitive), so a trailing newline fails.
alter table categories add constraint categories_icon_format check (icon ~ '^[a-z0-9-]{1,48}$');

-- ---------- grants (full 005 column sets plus color_hex) ----------
grant insert (name, name_ar, icon, color, color_hex, monthly_budget_egp) on categories to authenticated;
grant update (name, name_ar, icon, color, color_hex, disabled, monthly_budget_egp) on categories to authenticated;

grant insert (name, name_ar, color, color_hex) on tags to authenticated;
grant update (name, name_ar, color, color_hex, disabled) on tags to authenticated;
