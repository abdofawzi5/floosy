-- 017: add_cash_shortcut(p jsonb), a token-gated RPC so an iPhone Shortcut ("Hey Siri, cash 50 taxi")
-- saves one cash expense. NOT APPLIED by the task that wrote it (161). Applied right after 016.
--
-- What changes and why:
--   * The phone has no owner session and must never hold the sync token or the service-role key, so it
--     gets its own single-purpose token. Only its SHA-256 hash is stored, in private.config under the
--     new key 'shortcut_token_sha256'. The function hashes the sent token and compares the two hashes
--     (fixed length, so the compare leaks nothing useful about the token).
--   * Fails closed: an empty or missing token, a missing or malformed hash row, or a mismatch all
--     raise 'bad token'. The sync token is refused even if the owner stored its hash by mistake, so the
--     sync token cannot call this. ingest() still checks 'ingest_token' only, so the shortcut token
--     cannot call ingest() (as long as the owner picks a new random value, see Manual steps).
--   * Refuses unless settings.features->>'cash_shortcut' = 'true' (012). The token is checked first,
--     so a caller without the token cannot learn whether the flag is on.
--   * Input, validated at the boundary (anything else raises, nothing is written):
--       p = {"token": text, "amount": number or numeric string, "description": text}, no other keys.
--       amount: > 0 and <= 20000 (EGP cap, decided with the owner), at most 2 decimals.
--       description: the spoken text, trimmed, 1..80 characters, no control characters.
--   * Inserts exactly one row and nothing else: kind 'cash_expense', currency 'EGP', source 'manual',
--     bank 'cash', no account, no merchant, no rate, occurred_at = now() (today in Cairo). The row
--     passes 011's transactions_manual_shape as redefined by 016 (amount > 0, non-blank description,
--     cash shape, category_override not null) and 004's checks. transactions_guard (016) still runs:
--     it re-sets bank 'cash' and refuses a future date. The id is 004's default 'manual:' || uuid.
--   * Category: public.rule_category(description) (001), i.e. the owner's existing rules applied to the
--     spoken text. If no rule matches, or the matched category is not a spending category
--     (expense/installment, as 011's insert policy requires for cash_expense), it is 'uncategorised',
--     so the row shows up in the weekly check-in.
--   * Returns only {"id": <new id>, "amount": <amount>}.
--   * security definer, search_path '', schema-qualified names. Executable by anon only (the Shortcut
--     calls POST /rest/v1/rpc/add_cash_shortcut with the publishable key and body {"p": {...}});
--     revoked from public and authenticated.
--   * No new table, no policy or grant change on any table, nothing else granted to anon.
--     ingest() is not changed. transactions_guard, transactions_manual_shape and the policies of
--     016 are not changed.
--
-- Manual steps (owner, never in git):
--   blocked: owner step: create the Shortcut token and store its hash. On the Mac:
--       openssl rand -hex 32                      # the token; put it only in the iPhone Shortcut
--       printf %s '<token>' | shasum -a 256       # its hash (first field)
--     then in the Supabase dashboard SQL editor run this one statement with the hash, not the token:
--       insert into private.config (key, value) values ('shortcut_token_sha256', '<64 hex chars>')
--         on conflict (key) do update set value = excluded.value;
--     and turn on the "Cash shortcut" flag in Settings.
--   Rotate: make a new token, run the same statement with its hash, update the Shortcut.
--   The old token stops working at once. Disable: delete from private.config where key = 'shortcut_token_sha256';
--
-- shortcut: no rate limit; a leaked token can add many rows (each <= 20000) until rotated.
-- Upgrade if the token is ever shared beyond the owner's phone.

create or replace function public.add_cash_shortcut(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  stored text := (select c.value from private.config c where c.key = 'shortcut_token_sha256');
  tok    text;
  amt    numeric(14,2);
  descr  text;
  cat    text;
  new_id text;
begin
  if jsonb_typeof(p) is distinct from 'object' or jsonb_typeof(p->'token') is distinct from 'string' then
    raise exception 'bad token';
  end if;
  tok := p->>'token';
  if tok = '' or coalesce(stored, '') !~ '^[0-9a-fA-F]{64}$'
     or encode(pg_catalog.sha256(convert_to(tok, 'UTF8')), 'hex') <> lower(stored)
     or tok = (select c.value from private.config c where c.key = 'ingest_token') then
    raise exception 'bad token';
  end if;

  if not coalesce((select s.features->>'cash_shortcut' = 'true' from public.settings s where s.id), false) then
    raise exception 'cash shortcut is off';
  end if;

  if exists (select 1 from jsonb_object_keys(p) k where k not in ('token','amount','description')) then
    raise exception 'unknown field';
  end if;

  if coalesce(jsonb_typeof(p->'amount'), '') not in ('number','string')
     or btrim(p->>'amount') !~ '^[0-9]{1,5}(\.[0-9]{1,2})?$' then
    raise exception 'bad amount';
  end if;
  amt := btrim(p->>'amount')::numeric;
  if amt <= 0 or amt > 20000 then
    raise exception 'amount must be more than 0 and at most 20000';
  end if;

  if jsonb_typeof(p->'description') is distinct from 'string' then
    raise exception 'bad description';
  end if;
  descr := btrim(p->>'description');
  if char_length(descr) not between 1 and 80 or descr ~ '[[:cntrl:]]' then
    raise exception 'description must be 1 to 80 characters';
  end if;

  cat := public.rule_category(descr);
  if not exists (select 1 from public.categories c where c.id = cat and c.type in ('expense','installment')) then
    cat := 'uncategorised';
  end if;

  insert into public.transactions (source, bank, kind, currency, occurred_at, amount, description, category_override)
  values ('manual', 'cash', 'cash_expense', 'EGP', now(), amt, descr, cat)
  returning id into new_id;

  return jsonb_build_object('id', new_id, 'amount', amt);
end $$;
revoke all on function public.add_cash_shortcut(jsonb) from public, authenticated;
grant execute on function public.add_cash_shortcut(jsonb) to anon;

-- Self-check (run by hand after applying; all must return true):
--   select has_function_privilege('anon', 'public.add_cash_shortcut(jsonb)', 'execute'),
--          not has_function_privilege('authenticated', 'public.add_cash_shortcut(jsonb)', 'execute');
--   select prosecdef and proconfig = '{search_path=""}' from pg_proc where proname = 'add_cash_shortcut';
-- Made-up behaviour checks (all with a made-up token whose hash is stored, flag on unless stated):
--   {"token":"wrong","amount":50,"description":"taxi"}            -> 'bad token'
--   no 'shortcut_token_sha256' row, any token                      -> 'bad token'
--   the sync token (ingest_token)                                  -> 'bad token'
--   the shortcut token sent to ingest()                            -> 'bad token'
--   flag off                                                       -> 'cash shortcut is off'
--   amount 0, -5, 20000.01, "5e1", "abc", 1.234, true              -> refused
--   description "", "   ", 81 characters, "a\nb", 42               -> refused
--   extra key "bank":"CIB"                                         -> 'unknown field'
--   {"token":<ok>,"amount":"50","description":"  taxi  "}         -> {"id":"manual:...","amount":50.00};
--     row: cash_expense, EGP, manual, bank 'cash', description 'taxi', today (Cairo),
--     category from the rules or 'uncategorised'.
