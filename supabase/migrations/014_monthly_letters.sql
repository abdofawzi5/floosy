-- 014: stored monthly letters (the "letter" feature flag from 012).
-- NOT APPLIED by the task that wrote it (115). Applied after 013.
--
-- What changes and why:
--   * New table monthly_letters: one short plain-text summary per month and language.
--     The MCP server writes it (signed in as the owner); the web and future app read it.
--   * month is the first day of the month; lang is 'en' or 'ar'; body is 1..4000 characters.
--     Plain text only: the web renders body with textContent, never as HTML.
--   * RLS on, owner-only select/insert/update/delete via (select public.is_owner()).
--   * Column grants: select all; insert (month, lang, body); update (body) only, so a letter
--     cannot move to another month or language and created_at stays the first write time.
--   * Nothing granted to anon. ingest() is not changed.
-- Manual steps: none.

create table monthly_letters (
  month date not null check (month = date_trunc('month', month)::date),
  lang text not null check (lang in ('en','ar')),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  primary key (month, lang)
);

alter table monthly_letters enable row level security;

revoke all on monthly_letters from anon, authenticated;  -- 003 default privileges already do this; explicit for clarity
grant select, delete on monthly_letters to authenticated;
grant insert (month, lang, body) on monthly_letters to authenticated;
grant update (body) on monthly_letters to authenticated;

create policy owner_select on monthly_letters for select to authenticated
  using ((select public.is_owner()));
create policy owner_insert on monthly_letters for insert to authenticated
  with check ((select public.is_owner()));
create policy owner_update on monthly_letters for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
create policy owner_delete on monthly_letters for delete to authenticated
  using ((select public.is_owner()));

-- Self-check (run by hand after applying, as the owner; made-up text):
--   insert into monthly_letters (month, lang, body) values ('2026-10-01', 'en', 'Sample letter.');
--   insert into monthly_letters (month, lang, body) values ('2026-10-15', 'en', 'x');  -- must fail (month)
--   insert into monthly_letters (month, lang, body) values ('2026-10-01', 'fr', 'x');  -- must fail (lang)
--   insert into monthly_letters (month, lang, body) values ('2026-11-01', 'en', '');   -- must fail (body)
--   delete from monthly_letters where month = '2026-10-01';
