-- Live check for migrations 016 (statement source, delete_statement_batch) and 017 (add_cash_shortcut), task 162.
-- Needs 001..015 live (guard below). 016 and 017 are embedded verbatim in order (neither is live), each skipped when
-- already live; check_embed.py proves they are byte-identical to supabase/migrations. One transaction, never commits:
-- the last DO block RAISES the report. Send as ONE execute_sql query. Only made-up data: ZZTEST ids, fake uuids and a
-- made-up shortcut token (its hash is inserted inside the transaction only; real config rows are overwritten or deleted
-- inside it, rolled back). owner = 00..a001, non-owner = 00..b002. Rows are dated now() (Cairo today).
begin; select set_config('live_check.applied', 'migrations:', true);
do $g$ begin
  if to_regclass('public.tag_ranges') is null or to_regclass('public.checkins') is null or to_regclass('public.monthly_letters') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'worth_it')
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'settings' and column_name = 'features') then
    raise exception 'live guard: 001-015 are not live (tag_ranges, checkins, monthly_letters, worth_it or settings.features missing); apply them first';
  end if;
end $g$;
do $mig$ begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'transactions' and column_name = 'statement_ref') then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 016:live', true); return; end if;
  execute $sql016$
-- 016: bank-statement rows as a third transaction source ('statement').
-- NOT APPLIED by the task that wrote it (160). Task 164 applies it, after 013-015.
-- Migration 018 (task 153) later redefines the transactions constraints on top of these.
--
-- What changes and why:
--   * The owner imports rows from a bank statement through the MCP server (signed in as the owner,
--     so RLS and column grants apply). These are lines the SMS feed missed; they count like SMS rows.
--   * transactions.source check becomes ('sms','manual','statement') (004's inline check,
--     transactions_source_check, is dropped and re-added).
--   * New columns, null for SMS and manual rows, required for statement rows:
--       - statement_ref text unique: '<bank>:<reference or line hash>', e.g. 'CIB:3f9a0c'
--         (made-up). It must start with the row's own bank and ':', so the same reference at two
--         banks cannot collide. Re-importing the same statement hits the unique constraint, so an
--         insert with on_conflict=statement_ref and ignore-duplicates is a no-op (idempotent).
--       - statement_batch uuid: one id per import, sent by the MCP server. Used to undo an import.
--   * Statement-row shape (transactions_statement_shape): account_id not null, amount > 0,
--     currency a 3-letter code, kind in the SMS kinds except declined
--     (charge, refund, atm, xfer_out, xfer_in, salary, card_payment). cash_expense is already
--     refused for every non-manual row by 004's transactions_cash_expense_manual.
--     description is optional (column check <= 200 chars, 004). merchant_id is optional (FK).
--     category_override is optional: with none, the merchant's category or 'uncategorised' is used,
--     as for SMS rows.
--   * transactions_manual_shape (011) is redefined: its guard "source = 'sms' or (...)" becomes
--     "source <> 'manual' or (...)", so it keeps applying to manual rows only. Body otherwise 011's.
--   * Bank: the trigger sets bank from accounts.bank for statement rows on insert (as for manual
--     rows), so a client cannot pick a bank that does not match the account.
--   * Id: a column default cannot depend on source, so the trigger sets id = 'stmt:' ||
--     gen_random_uuid() on every statement insert (the client has no grant on id). SMS ids are
--     message GUIDs and manual ids start 'manual:', so none collide.
--   * sms_id (004, generated: id only when source = 'sms') stays null for statement rows. No change.
--   * Insert: new policy owner_insert_statement (owner, source 'statement', Cairo date not in the
--     future, fx_source null or 'manual'). The trigger also refuses a future date.
--     Column grant: insert (statement_ref, statement_batch). No update grant on either.
--   * Updates: statement rows are read-only except category, note, rate and worth_it. 013's guard
--     already freezes every non-manual row; statement_ref and statement_batch are added to the
--     frozen list (for every non-manual row).
--   * Delete: decided with the owner (2026-11-29): a mistaken import is undone as a whole batch only.
--     There is no delete policy for statement rows (004's owner_delete_manual stays manual-only), so
--     a single statement row cannot be deleted. delete_statement_batch(batch uuid) deletes every
--     statement row of one batch; security definer, owner-only (fails closed: is_owner() false or
--     null raises), executable by authenticated only, never anon. Their transaction_tags rows go
--     with them (005: on delete cascade).
--   * Rates: statement rows are rated like SMS rows. pending_fx_dates and set_fx_rates (011) skip
--     manual non-USD rows only, so a foreign statement row gets the API rate. No change.
--   * Views (checked, not changed): v_transactions (015) has no source filter and lists its columns
--     by name, so statement rows show and count by kind exactly like SMS rows in v_transactions,
--     v_spending, v_monthly_summary, v_monthly_totals, v_month_rates and v_monthly_regret; the new
--     columns are not added to it. v_review (011) keeps counting source = 'sms' rows only: it is the
--     queue of merchants seen in the SMS feed, and its example_sms is looked up in raw_sms by
--     max(t.id); a 'stmt:...' id has no raw_sms row (and sorts after GUIDs), so it would blank it.
--   * Nothing is granted to anon. ingest() is not changed (008 token check, 011 body); it never sends
--     source, so its rows stay 'sms' and the new columns stay null.
--
-- transactions_guard diff vs 013 (its latest definition):
--   1. statement_ref, statement_batch added to the frozen column tuple of the non-manual branch.
--   2. "if new.source = 'manual'" becomes "if new.source in ('manual','statement')" (future-date
--      check and bank from account); the future-date message names the source.
--   3. New: on INSERT of a statement row, new.id := 'stmt:' || gen_random_uuid().
--   Trigger, security (invoker), search_path and revoke are unchanged.
--
-- Manual steps: none.

-- ---------- source + statement columns ----------
alter table public.transactions drop constraint transactions_source_check;
alter table public.transactions add constraint transactions_source_check
  check (source in ('sms','manual','statement'));

alter table public.transactions
  add column statement_ref   text,
  add column statement_batch uuid,
  add constraint transactions_statement_ref_key unique (statement_ref);

-- ---------- shapes ----------
alter table public.transactions drop constraint transactions_manual_shape;
alter table public.transactions add constraint transactions_manual_shape check (
  source <> 'manual' or (
    amount > 0
    and btrim(coalesce(description, '')) <> ''
    and kind in ('charge','refund','cash_expense','atm','xfer_out','xfer_in','salary','card_payment')
    and currency ~ '^[A-Z]{3}$'
    and ((bank = 'cash' and account_id is null and kind = 'cash_expense')
         or (account_id is not null and kind <> 'cash_expense'))
    and (kind not in ('charge','refund','cash_expense') or category_override is not null)));

alter table public.transactions add constraint transactions_statement_shape check (
  case when source = 'statement' then
    account_id is not null
    and amount > 0
    and currency ~ '^[A-Z]{3}$'
    and kind in ('charge','refund','atm','xfer_out','xfer_in','salary','card_payment')
    and statement_batch is not null
    and statement_ref is not null
    and char_length(statement_ref) between char_length(bank) + 2 and 200
    and left(statement_ref, char_length(bank) + 1) = bank || ':'
    and statement_ref !~ '[[:cntrl:]]'
  else statement_ref is null and statement_batch is null end);

-- ---------- guard: 013's body; statement rows get bank, id and date check; refs frozen ----------
create or replace function public.transactions_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.source <> 'manual' then
    if (new.occurred_at, new.bank, new.account_id, new.kind, new.currency, new.amount,
        new.merchant_id, new.source, new.description, new.statement_ref, new.statement_batch)
       is distinct from
       (old.occurred_at, old.bank, old.account_id, old.kind, old.currency, old.amount,
        old.merchant_id, old.source, old.description, old.statement_ref, old.statement_batch) then
      raise exception 'bank transactions are read-only except category, note, rate and worth it';
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and new.source is distinct from old.source then
    raise exception 'source is read-only';
  end if;
  if new.source in ('manual','statement') then
    if (new.occurred_at at time zone 'Africa/Cairo')::date > (now() at time zone 'Africa/Cairo')::date then
      raise exception 'a % transaction cannot be dated in the future', new.source;
    end if;
    -- A missing account gives null here; the FK and not-null then reject the row.
    new.bank := case when new.account_id is null and new.source = 'manual' then 'cash'
                     else (select a.bank from public.accounts a where a.id = new.account_id) end;
  end if;
  if tg_op = 'INSERT' and new.source = 'statement' then
    new.id := 'stmt:' || gen_random_uuid()::text;  -- 016: a column default cannot depend on source
  end if;
  return new;
end $$;
revoke all on function public.transactions_guard() from public, anon, authenticated;

-- ---------- grants (on top of 003, 004, 011, 013; still none on id, no update on the new columns) ----------
grant insert (statement_ref, statement_batch) on public.transactions to authenticated;

-- ---------- insert policy for statement rows (011's owner_insert_manual is kept) ----------
create policy owner_insert_statement on public.transactions for insert to authenticated
  with check ((select public.is_owner())
              and source = 'statement'
              and (occurred_at at time zone 'Africa/Cairo')::date <= (now() at time zone 'Africa/Cairo')::date
              and (fx_source is null or fx_source = 'manual'));

-- ---------- undo one import: whole batch only ----------
create or replace function public.delete_statement_batch(batch uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not coalesce((select public.is_owner()), false) then
    raise exception 'not allowed';
  end if;
  if batch is null then
    raise exception 'batch is required';
  end if;
  delete from public.transactions t where t.source = 'statement' and t.statement_batch = batch;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.delete_statement_batch(uuid) from public, anon;
grant execute on function public.delete_statement_batch(uuid) to authenticated;

-- Self-check (run by hand after applying; all must return true):
--   select pg_get_constraintdef(oid) like '%statement%' from pg_constraint
--    where conname = 'transactions_source_check';
--   select not has_function_privilege('anon', 'public.delete_statement_batch(uuid)', 'execute');
--   select not exists (select 1 from information_schema.role_column_grants
--                      where grantee = 'anon' and table_name = 'transactions');
--   select (select attname from pg_attribute where attrelid = 'public.v_transactions'::regclass
--           and attnum > 0 order by attnum desc limit 1) = 'worth_it';  -- view unchanged
-- Made-up behaviour checks (task 162 writes the live tests):
--   insert a statement charge on account 'CIB:main' with statement_ref 'CIB:abc123' -> id 'stmt:...',
--   bank 'CIB', sms_id null; the same insert again with on conflict (statement_ref) do nothing -> 0 rows;
--   statement_ref 'HSBC:abc123' on a CIB account -> transactions_statement_shape fails;
--   kind 'declined' or 'cash_expense' -> rejected; update amount -> 'bank transactions are read-only';
--   delete by id as owner -> 0 rows (no policy); delete_statement_batch(<batch>) -> the batch's count.
$sql016$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 016:embedded', true);
end $mig$;
do $mig$ begin
  if to_regprocedure('public.add_cash_shortcut(jsonb)') is not null then
    perform set_config('live_check.applied', current_setting('live_check.applied') || ' 017:live', true); return; end if;
  execute $sql017$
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
$sql017$; perform set_config('live_check.applied', current_setting('live_check.applied') || ' 017:embedded', true);
end $mig$;
insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001') on conflict (key) do update set value = excluded.value;
delete from rules;  -- real rules would change the 017 categories; rolled back
update settings set features = features || '{"cash_shortcut": true}'::jsonb;
insert into private.config (key, value) values ('shortcut_token_sha256', encode(sha256(convert_to('zz-test-token-0001', 'UTF8')), 'hex')) on conflict (key) do update set value = excluded.value;
insert into private.config (key, value) values ('ingest_token', 'zz-sync-token-0001') on conflict (key) do update set value = excluded.value;
insert into categories (id, name, type) values ('uncategorised', 'Uncategorised', 'expense'), ('zz_test_a', 'ZZTEST Category A', 'expense'),
  ('zz_test_inc', 'ZZTEST Income', 'income') on conflict (id) do nothing;
insert into rules (priority, pattern, category_id) values (1, 'zztestrule', 'zz_test_a'), (2, 'zztestinc', 'zz_test_inc');
insert into tags (id, name, name_ar, color, disabled) values ('zztest-tag-r', 'ZZTEST Tag R', 'ZZTEST وسم R', 1, false);
insert into accounts (id, bank, type) values ('ZZTEST:0001', 'CIB', 'credit card'), ('ZZTEST:0002', 'HSBC', 'credit card');
insert into merchants (id) values ('ZZTEST M');
insert into raw_sms (id, received_at, sender, body, parsed) values ('zztest-s1', now(), 'ZZTEST', 'Fake SMS zztest-s1', true);
insert into transactions (id, occurred_at, bank, account_id, kind, currency, amount, merchant_id) values
  ('zztest-s1', now(), 'CIB', 'ZZTEST:0001', 'charge', 'EGP', 100, 'ZZTEST M');
create temp table rls_results (n serial, check_name text, result text, detail text);
create function pg_temp.chk(p_name text, p_role text, p_uid text, p_sql text, p_expect text) returns void language plpgsql as $f$
declare v_n numeric; v_state text; v_msg text; v_pass boolean;  -- p_expect: positive | zero | denied (42501) | raises (P0001) | state:NNNNN
begin
  if p_role is not null then
    perform set_config('request.jwt.claims', case when p_uid is null then json_build_object('role', p_role)::text else json_build_object('sub', p_uid, 'role', p_role)::text end, true);
    perform set_config('request.jwt.claim.sub', coalesce(p_uid, ''), true); perform set_config('role', p_role, true);
  end if;
  begin execute p_sql into v_n; exception when others then v_state := sqlstate; v_msg := sqlerrm; end;
  perform set_config('role', 'none', true); perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  v_pass := case p_expect when 'positive' then v_state is null and v_n > 0 when 'zero' then v_state is null and v_n = 0
    when 'denied' then v_state = '42501' when 'raises' then v_state = 'P0001' else v_state = substr(p_expect, 7) end;
  insert into rls_results (check_name, result, detail) values (p_name, case when v_pass then 'PASS' else 'FAIL' end, 'expect ' || p_expect || case when v_pass then '' else format('; got %s %s', coalesce(v_state, v_n::text), v_msg) end);
end $f$;
-- o = owner, x = non-owner authenticated, a = anon, s = session role (postgres); cnt = run a DML and count its rows
create function pg_temp.o(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, 'authenticated', '00000000-0000-4000-8000-00000000a001', q, e) $f$;
create function pg_temp.x(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, 'authenticated', '00000000-0000-4000-8000-00000000b002', q, e) $f$;
create function pg_temp.a(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, 'anon', null, q, e) $f$;
create function pg_temp.s(n text, q text, e text) returns void language sql as $f$ select pg_temp.chk(n, null, null, q, e) $f$;
create function pg_temp.cnt(q text) returns text language sql as $f$ select 'with r as (' || q || ' returning 1) select count(*) from r' $f$;
-- sc: call add_cash_shortcut as anon with a JSON text, expect P0001 with exactly this message
create function pg_temp.sc(p_name text, p_payload text, p_msg text) returns void language plpgsql as $f$
declare v_state text; v_msg text;
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('request.jwt.claim.sub', '', true); perform set_config('role', 'anon', true);
  begin perform public.add_cash_shortcut(p_payload::jsonb); exception when others then v_state := sqlstate; v_msg := sqlerrm; end;
  perform set_config('role', 'none', true); perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  insert into rls_results (check_name, result, detail) values (p_name, case when v_state = 'P0001' and v_msg = p_msg then 'PASS' else 'FAIL' end,
    'expect P0001 ' || p_msg || case when v_state = 'P0001' and v_msg = p_msg then '' else format('; got %s %s', coalesce(v_state, 'no error'), v_msg) end);
end $f$;
-- st: a statement-row insert (SQL fragments in, defaults = a valid CIB charge); mn: a manual-row insert
create function pg_temp.st(ref text default $d$'CIB:zz0001'$d$, kind text default $d$'charge'$d$, cur text default $d$'EGP'$d$, amt text default '10',
  acct text default $d$'ZZTEST:0001'$d$, batch text default $d$'00000000-0000-4000-8000-0000000000b1'$d$, ts text default 'now()', xc text default '', xv text default '')
  returns text language sql as $f$ select format('insert into transactions (occurred_at, source, kind, currency, amount, description, account_id, statement_ref, statement_batch%s)
  values (%s, ''statement'', %s, %s, %s, ''ZZTEST stmt'', %s, %s, %s%s)', xc, ts, kind, cur, amt, acct, ref, batch, xv) $f$;
create function pg_temp.mn(kind text default $d$'charge'$d$, cur text default $d$'EGP'$d$, amt text default '10', descr text default $d$'ZZTEST man'$d$,
  acct text default $d$'ZZTEST:0001'$d$, cat text default $d$'zz_test_a'$d$, xc text default '', xv text default '')
  returns text language sql as $f$ select format('insert into transactions (occurred_at, source, kind, currency, amount, description, account_id, category_override%s)
  values (now(), ''manual'', %s, %s, %s, %s, %s, %s%s)', xc, kind, cur, amt, descr, acct, cat, xv) $f$;
do $$
declare
  k text; c text; b1 constant text := '00000000-0000-4000-8000-0000000000b1'; b2 constant text := '00000000-0000-4000-8000-0000000000b2';
  pre constant text := '{"token":"zz-test-token-0001",';
  badtok constant text := 'bad token'; capmsg constant text := 'amount must be more than 0 and at most 20000'; dmsg constant text := 'description must be 1 to 80 characters';
begin
  -- ===== 016: statement rows =====
  perform pg_temp.o('016 owner inserts a statement charge', pg_temp.cnt(pg_temp.st()), 'positive');
  perform pg_temp.s('016 row shape: id stmt:<uuid>, bank from account, source, sms_id null, batch kept', $q$select count(*) from transactions where statement_ref = 'CIB:zz0001' and id ~ '^stmt:[0-9a-f-]{36}$' and bank = 'CIB' and source = 'statement' and sms_id is null and statement_batch = '00000000-0000-4000-8000-0000000000b1' and merchant_id is null and amount = 10$q$, 'positive');
  perform pg_temp.o('016 same ref again refused (unique)', pg_temp.cnt(pg_temp.st()), 'state:23505');
  perform pg_temp.o('016 same ref with on conflict do nothing is a no-op (idempotent import)', pg_temp.cnt(pg_temp.st() || ' on conflict (statement_ref) do nothing'), 'zero');
  perform pg_temp.s('016 still exactly one row for that ref', $q$select (count(*) = 1)::int from transactions where statement_ref = 'CIB:zz0001'$q$, 'positive');
  foreach k in array array['refund','atm','xfer_out','xfer_in','salary','card_payment'] loop
    perform pg_temp.o('016 kind ' || k || ' accepted', pg_temp.cnt(pg_temp.st(ref => quote_literal('CIB:zzk-' || k), kind => quote_literal(k))), 'positive');
  end loop;
  perform pg_temp.o('016 other bank: HSBC ref on HSBC account ok (bank from account)', pg_temp.cnt(pg_temp.st(ref => $q$'HSBC:zz0003'$q$, acct => $q$'ZZTEST:0002'$q$, batch => quote_literal(b2))), 'positive');
  perform pg_temp.s('016 its bank is HSBC', $q$select count(*) from transactions where statement_ref = 'HSBC:zz0003' and bank = 'HSBC'$q$, 'positive');
  perform pg_temp.o('016 row with a merchant ok', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0004'$q$, batch => quote_literal(b2), xc => ', merchant_id', xv => $q$, 'ZZTEST M'$q$)), 'positive');
  perform pg_temp.o('016 foreign row with a manual rate ok', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0005'$q$, cur => $q$'USD'$q$, batch => quote_literal(b2), xc => ', fx_rate, fx_source', xv => $q$, 50, 'manual'$q$)), 'positive');
  perform pg_temp.o('016 api rate refused on insert (RLS)', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0006'$q$, cur => $q$'USD'$q$, xc => ', fx_rate, fx_source', xv => $q$, 50, 'api'$q$)), 'denied');
  perform pg_temp.o('016 ref of another bank on a CIB account refused', pg_temp.cnt(pg_temp.st(ref => $q$'HSBC:zz0007'$q$)), 'state:23514');
  perform pg_temp.o('016 ref without bank prefix refused', pg_temp.cnt(pg_temp.st(ref => $q$'zz0007'$q$)), 'state:23514');
  perform pg_temp.o('016 prefix of a longer bank name refused (CIBX:)', pg_temp.cnt(pg_temp.st(ref => $q$'CIBX:zz0007'$q$)), 'state:23514');
  perform pg_temp.o('016 ref that is only the prefix refused', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:'$q$)), 'state:23514');
  perform pg_temp.o('016 ref with a control character refused', pg_temp.cnt(pg_temp.st(ref => $q$E'CIB:zz\n7'$q$)), 'state:23514');
  perform pg_temp.o('016 ref of 200 chars ok', pg_temp.cnt(pg_temp.st(ref => quote_literal('CIB:' || repeat('r', 196)))), 'positive');
  perform pg_temp.o('016 ref of 201 chars refused', pg_temp.cnt(pg_temp.st(ref => quote_literal('CIB:' || repeat('r', 197)))), 'state:23514');
  perform pg_temp.o('016 null ref refused', pg_temp.cnt(pg_temp.st(ref => 'null')), 'state:23514');
  perform pg_temp.o('016 null batch refused', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0008'$q$, batch => 'null')), 'state:23514');
  perform pg_temp.o('016 kind declined refused', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0009'$q$, kind => $q$'declined'$q$)), 'state:23514');
  perform pg_temp.o('016 kind cash_expense refused', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0009'$q$, kind => $q$'cash_expense'$q$)), 'state:23514');
  perform pg_temp.o('016 amount 0 refused', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0009'$q$, amt => '0')), 'state:23514');
  perform pg_temp.o('016 negative amount refused', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0009'$q$, amt => '-5')), 'state:23514');
  perform pg_temp.o('016 currency eg refused', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0009'$q$, cur => $q$'eg'$q$)), 'state:23514');
  perform pg_temp.o('016 no account refused (bank cannot be set)', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0009'$q$, acct => 'null')), 'state:23502');
  perform pg_temp.o('016 unknown account refused', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0009'$q$, acct => $q$'ZZTEST:nope'$q$)), 'state:23502');
  perform pg_temp.o('016 future date refused (guard)', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0009'$q$, ts => $q$now() + interval '3 days'$q$)), 'raises');
  perform pg_temp.o('016 old date ok', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0010'$q$, ts => $q$'2000-01-05 10:00+00'$q$)), 'positive');
  perform pg_temp.o('016 owner cannot insert an sms row', pg_temp.cnt(replace(pg_temp.st(ref => $q$'CIB:zz0011'$q$), '''statement''', '''sms''')), 'denied');
  perform pg_temp.o('016 owner cannot set id on insert (no grant)', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0011'$q$, xc => ', id', xv => $q$, 'stmt:mine'$q$)), 'denied');
  perform pg_temp.o('016 a bank sent on insert is overridden by the account bank', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0011'$q$, xc => ', bank', xv => $q$, 'HSBC'$q$)), 'positive');
  perform pg_temp.s('016 that row got bank CIB', $q$select count(*) from transactions where statement_ref = 'CIB:zz0011' and bank = 'CIB'$q$, 'positive');
  perform pg_temp.x('016 non-owner cannot insert a statement row', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0012'$q$)), 'denied');
  perform pg_temp.a('016 anon cannot insert a statement row', pg_temp.cnt(pg_temp.st(ref => $q$'CIB:zz0012'$q$)), 'denied');
  -- manual shape (011 cases) after the redefinition
  perform pg_temp.o('016 manual charge ok', pg_temp.cnt(pg_temp.mn()), 'positive');
  perform pg_temp.o('016 manual cash expense ok (no account)', pg_temp.cnt(pg_temp.mn(kind => $q$'cash_expense'$q$, acct => 'null')), 'positive');
  perform pg_temp.o('016 manual atm without category ok', pg_temp.cnt(pg_temp.mn(kind => $q$'atm'$q$, cat => 'null')), 'positive');
  perform pg_temp.o('016 manual USD charge ok', pg_temp.cnt(pg_temp.mn(cur => $q$'USD'$q$)), 'positive');
  perform pg_temp.o('016 manual amount 0 refused', pg_temp.cnt(pg_temp.mn(amt => '0')), 'state:23514');
  perform pg_temp.o('016 manual negative amount refused', pg_temp.cnt(pg_temp.mn(amt => '-1')), 'state:23514');
  perform pg_temp.o('016 manual blank description refused', pg_temp.cnt(pg_temp.mn(descr => $q$'   '$q$)), 'state:23514');
  perform pg_temp.o('016 manual kind declined refused', pg_temp.cnt(pg_temp.mn(kind => $q$'declined'$q$)), 'state:23514');
  perform pg_temp.o('016 manual cash expense with an account refused', pg_temp.cnt(pg_temp.mn(kind => $q$'cash_expense'$q$)), 'state:23514');
  perform pg_temp.o('016 manual charge without an account refused', pg_temp.cnt(pg_temp.mn(acct => 'null')), 'state:23514');
  perform pg_temp.o('016 manual charge without category refused (RLS)', pg_temp.cnt(pg_temp.mn(cat => 'null')), 'denied');
  perform pg_temp.o('016 manual currency eg refused', pg_temp.cnt(pg_temp.mn(cur => $q$'eg'$q$)), 'state:23514');
  perform pg_temp.o('016 manual row with a statement_ref refused', pg_temp.cnt(pg_temp.mn(xc => ', statement_ref, statement_batch', xv => $q$, 'CIB:zz0013', '00000000-0000-4000-8000-0000000000b1'$q$)), 'state:23514');
  perform pg_temp.o('016 manual row with only a batch refused', pg_temp.cnt(pg_temp.mn(xc => ', statement_batch', xv => $q$, '00000000-0000-4000-8000-0000000000b1'$q$)), 'state:23514');
  perform pg_temp.o('016 manual future date still refused', pg_temp.cnt(replace(pg_temp.mn(), 'values (now()', $q$values (now() + interval '3 days'$q$)), 'raises');
  perform pg_temp.s('016 SMS fixture row has null statement columns', $q$select count(*) from transactions where id = 'zztest-s1' and statement_ref is null and statement_batch is null$q$, 'positive');
  -- guard: statement rows are read-only except category, note, rate, worth it
  foreach c in array array['amount = 11', 'occurred_at = now() - interval ''1 day''', 'kind = ''refund''', 'currency = ''USD''', 'merchant_id = ''ZZTEST M''', 'account_id = ''ZZTEST:0002''', 'description = ''ZZTEST x''', 'amount = 11, worth_it = true'] loop
    perform pg_temp.o('016 statement row frozen: ' || c, pg_temp.cnt('update transactions set ' || c || ' where statement_ref = ''CIB:zz0001'''), 'raises');
  end loop;
  foreach c in array array['statement_ref = ''CIB:zz9999''', 'statement_batch = null', 'source = ''manual''', 'bank = ''HSBC''', 'id = ''zztest-zz'''] loop
    perform pg_temp.o('016 no update grant: ' || c, pg_temp.cnt('update transactions set ' || c || ' where statement_ref = ''CIB:zz0001'''), 'denied');
  end loop;
  foreach c in array array['statement_ref = ''CIB:zz9999''', 'statement_batch = null', 'source = ''manual'''] loop
    perform pg_temp.s('016 guard freezes even for the session role: ' || c, pg_temp.cnt('update transactions set ' || c || ' where statement_ref = ''CIB:zz0001'''), 'raises');
  end loop;
  perform pg_temp.s('016 guard freezes statement_ref on an SMS row too', pg_temp.cnt($q$update transactions set statement_ref = 'CIB:zz9998' where id = 'zztest-s1'$q$), 'raises');
  perform pg_temp.o('016 owner edits category, note, worth_it on a statement row', pg_temp.cnt($q$update transactions set category_override = 'zz_test_a', note = 'ZZTEST', worth_it = false where statement_ref = 'CIB:zz0001'$q$), 'positive');
  perform pg_temp.x('016 non-owner update changes 0 rows', pg_temp.cnt($q$update transactions set note = 'hacked' where source = 'statement'$q$), 'zero');
  perform pg_temp.a('016 anon cannot update a statement row', pg_temp.cnt($q$update transactions set note = 'hacked' where source = 'statement'$q$), 'denied');
  perform pg_temp.o('016 owner delete of a single statement row changes 0 rows (no policy)', pg_temp.cnt($q$delete from transactions where statement_ref = 'CIB:zz0001'$q$), 'zero');
  perform pg_temp.o('016 owner cannot delete any statement row directly', pg_temp.cnt($q$delete from transactions where source = 'statement'$q$), 'zero');
  perform pg_temp.x('016 non-owner delete changes 0 rows', pg_temp.cnt($q$delete from transactions where source = 'statement'$q$), 'zero');
  perform pg_temp.a('016 anon cannot delete', pg_temp.cnt($q$delete from transactions where source = 'statement'$q$), 'denied');
  perform pg_temp.o('016 owner reads statement rows', $q$select count(*) from transactions where source = 'statement'$q$, 'positive');
  perform pg_temp.x('016 non-owner sees no statement rows', $q$select count(*) from transactions where source = 'statement'$q$, 'zero');
  perform pg_temp.a('016 anon cannot read statement_ref', 'select count(statement_ref) from transactions', 'denied');
  perform pg_temp.s('016 anon has no column grant on transactions', $q$select (not exists (select 1 from information_schema.role_column_grants where grantee = 'anon' and table_name = 'transactions'))::int$q$, 'positive');
  -- views
  perform pg_temp.o('016 v_transactions lists statement rows', $q$select count(*) from v_transactions where id like 'stmt:%'$q$, 'positive');
  perform pg_temp.o('016 v_spending counts the statement charge', $q$select count(*) from v_spending where id like 'stmt:%' and kind = 'charge'$q$, 'positive');
  perform pg_temp.x('016 non-owner sees none of them', $q$select count(*) from v_transactions where id like 'stmt:%'$q$, 'zero');
  perform pg_temp.s('016 v_transactions still ends with worth_it (no new columns)', $q$select (attname = 'worth_it')::int from pg_attribute where attrelid = 'public.v_transactions'::regclass and attnum > 0 order by attnum desc limit 1$q$, 'positive');
  perform pg_temp.s('016 v_review has its 5 columns', $q$select (count(*) = 5)::int from information_schema.columns where table_schema = 'public' and table_name = 'v_review'$q$, 'positive');
  perform pg_temp.o('016 v_review ignores the merchant''s statement row (1 SMS, SMS example)', $q$select (tx_count = 1 and example_sms = 'Fake SMS zztest-s1')::int from v_review where merchant_id = 'ZZTEST M'$q$, 'positive');
  -- delete_statement_batch
  perform pg_temp.s('016 delete_statement_batch is security definer, search_path empty', $q$select (prosecdef and proconfig = array['search_path=""'])::int from pg_proc where oid = 'public.delete_statement_batch(uuid)'::regprocedure$q$, 'positive');
  perform pg_temp.s('016 delete_statement_batch: authenticated yes, anon no, public no', $q$select (has_function_privilege('authenticated', 'public.delete_statement_batch(uuid)', 'execute') and not has_function_privilege('anon', 'public.delete_statement_batch(uuid)', 'execute') and not exists (select 1 from pg_proc p, aclexplode(p.proacl) a where p.oid = 'public.delete_statement_batch(uuid)'::regprocedure and a.grantee = 0))::int$q$, 'positive');
  perform pg_temp.a('016 anon cannot call delete_statement_batch', format($q$select public.delete_statement_batch(%L)$q$, b1), 'denied');
  perform pg_temp.x('016 non-owner delete_statement_batch raises, deletes nothing', format($q$select public.delete_statement_batch(%L)$q$, b1), 'raises');
  perform pg_temp.chk('016 authenticated without an owner uid raises', 'authenticated', null, format($q$select public.delete_statement_batch(%L)$q$, b1), 'raises');
  perform pg_temp.o('016 owner with a null batch raises', 'select public.delete_statement_batch(null)', 'raises');
  perform pg_temp.o('016 owner with an unknown batch deletes 0', $q$select public.delete_statement_batch('00000000-0000-4000-8000-0000000000ff')$q$, 'zero');
  perform pg_temp.s('016 nothing was deleted by the refused calls', format($q$select (count(*) >= 8)::int from transactions where statement_batch = %L$q$, b1), 'positive');
  perform pg_temp.s('016 tag a batch row to test the cascade', pg_temp.cnt($q$insert into transaction_tags (transaction_id, tag_id) select id, 'zztest-tag-r' from transactions where statement_ref = 'CIB:zz0001'$q$), 'positive');
  perform pg_temp.s('016 fails closed when owner_uid is not configured', pg_temp.cnt($q$delete from private.config where key = 'owner_uid'$q$), 'positive');
  perform pg_temp.o('016 owner call raises while owner_uid is missing', format($q$select public.delete_statement_batch(%L)$q$, b1), 'raises');
  perform pg_temp.s('016 owner_uid restored', pg_temp.cnt($q$insert into private.config (key, value) values ('owner_uid', '00000000-0000-4000-8000-00000000a001')$q$), 'positive');
  perform pg_temp.s('016 batch 1 size before undo (one per ok row)', format($q$select (count(*) = 10)::int from transactions where statement_batch = %L$q$, b1), 'positive');
  perform pg_temp.o('016 owner undoes batch 1 and gets its count', format($q$select (public.delete_statement_batch(%L) = 10)::int$q$, b1), 'positive');
  perform pg_temp.s('016 batch 1 is gone', format($q$select count(*) from transactions where statement_batch = %L$q$, b1), 'zero');
  perform pg_temp.s('016 its tag links went with it', $q$select count(*) from transaction_tags where transaction_id like 'stmt:%'$q$, 'zero');
  perform pg_temp.s('016 batch 2 is untouched', format($q$select (count(*) = 3)::int from transactions where statement_batch = %L$q$, b2), 'positive');
  perform pg_temp.s('016 SMS and manual rows are untouched', $q$select (count(*) filter (where id = 'zztest-s1') = 1 and count(*) filter (where source = 'manual') >= 4)::int from transactions$q$, 'positive');
  perform pg_temp.o('016 owner undoes batch 2 (3 rows)', format($q$select (public.delete_statement_batch(%L) = 3)::int$q$, b2), 'positive');
  perform pg_temp.o('016 undo twice deletes 0', format($q$select public.delete_statement_batch(%L)$q$, b2), 'zero');

  -- ===== 017: add_cash_shortcut =====
  create temp table n0 as select count(*)::int c from transactions where source = 'manual';
  perform pg_temp.s('017 add_cash_shortcut is security definer, search_path empty', $q$select (prosecdef and proconfig = array['search_path=""'])::int from pg_proc where oid = 'public.add_cash_shortcut(jsonb)'::regprocedure$q$, 'positive');
  perform pg_temp.s('017 execute: anon only (not authenticated, not public)', $q$select (has_function_privilege('anon', 'public.add_cash_shortcut(jsonb)', 'execute') and not has_function_privilege('authenticated', 'public.add_cash_shortcut(jsonb)', 'execute') and not exists (select 1 from pg_proc p, aclexplode(p.proacl) a where p.oid = 'public.add_cash_shortcut(jsonb)'::regprocedure and a.grantee = 0))::int$q$, 'positive');
  perform pg_temp.o('017 owner (authenticated) cannot execute it', $q$select count(*) from (select public.add_cash_shortcut('{"token":"zz-test-token-0001","amount":5,"description":"x"}'::jsonb)) z$q$, 'denied');
  perform pg_temp.x('017 non-owner (authenticated) cannot execute it', $q$select count(*) from (select public.add_cash_shortcut('{"token":"zz-test-token-0001","amount":5,"description":"x"}'::jsonb)) z$q$, 'denied');
  -- token: fails closed, always the same message
  perform pg_temp.sc('017 wrong token', '{"token":"wrong","amount":50,"description":"taxi"}', badtok);
  perform pg_temp.sc('017 empty token', '{"token":"","amount":50,"description":"taxi"}', badtok);
  perform pg_temp.sc('017 missing token', '{"amount":50,"description":"taxi"}', badtok);
  perform pg_temp.sc('017 non-string token', '{"token":42,"amount":50,"description":"taxi"}', badtok);
  perform pg_temp.sc('017 null token', '{"token":null,"amount":50,"description":"taxi"}', badtok);
  perform pg_temp.sc('017 payload not an object', '"zz-test-token-0001"', badtok);
  perform pg_temp.sc('017 token with different case', '{"token":"ZZ-TEST-TOKEN-0001","amount":50,"description":"taxi"}', badtok);
  perform pg_temp.sc('017 wrong token with a bad amount still says bad token', '{"token":"wrong","amount":-1,"description":"","x":1}', badtok);
  perform pg_temp.s('017 sync token as the stored hash: store its hash', pg_temp.cnt($q$update private.config set value = encode(sha256(convert_to('zz-sync-token-0001', 'UTF8')), 'hex') where key = 'shortcut_token_sha256'$q$), 'positive');
  perform pg_temp.sc('017 the sync token is refused even when its hash is stored', '{"token":"zz-sync-token-0001","amount":50,"description":"taxi"}', badtok);
  perform pg_temp.s('017 restore the shortcut hash', pg_temp.cnt($q$update private.config set value = encode(sha256(convert_to('zz-test-token-0001', 'UTF8')), 'hex') where key = 'shortcut_token_sha256'$q$), 'positive');
  perform pg_temp.a('017 the shortcut token does not open ingest()', $q$select count(*) from (select public.ingest('{"token":"zz-test-token-0001"}'::jsonb)) z$q$, 'raises');
  perform pg_temp.s('017 malformed stored hash: store garbage', pg_temp.cnt($q$update private.config set value = 'not-a-hash' where key = 'shortcut_token_sha256'$q$), 'positive');
  perform pg_temp.sc('017 malformed stored hash fails closed', pre || '"amount":50,"description":"taxi"}', badtok);
  perform pg_temp.s('017 short stored hash: store 63 chars', pg_temp.cnt(format($q$update private.config set value = %L where key = 'shortcut_token_sha256'$q$, repeat('a', 63))), 'positive');
  perform pg_temp.sc('017 short stored hash fails closed', pre || '"amount":50,"description":"taxi"}', badtok);
  perform pg_temp.s('017 delete the hash row', pg_temp.cnt($q$delete from private.config where key = 'shortcut_token_sha256'$q$), 'positive');
  perform pg_temp.sc('017 missing hash row fails closed (good token)', pre || '"amount":50,"description":"taxi"}', badtok);
  perform pg_temp.sc('017 missing hash row fails closed (empty token)', '{"token":"","amount":50,"description":"taxi"}', badtok);
  perform pg_temp.s('017 store the made-up hash again', pg_temp.cnt($q$insert into private.config (key, value) values ('shortcut_token_sha256', encode(sha256(convert_to('zz-test-token-0001', 'UTF8')), 'hex'))$q$), 'positive');
  -- flag
  perform pg_temp.s('017 flag off', pg_temp.cnt($q$update settings set features = features || '{"cash_shortcut": false}'$q$), 'positive');
  perform pg_temp.sc('017 flag off refuses a good call', pre || '"amount":50,"description":"taxi"}', 'cash shortcut is off');
  perform pg_temp.sc('017 flag off: a wrong token still only says bad token', '{"token":"wrong","amount":50,"description":"taxi"}', badtok);
  perform pg_temp.s('017 flag missing', pg_temp.cnt($q$update settings set features = features - 'cash_shortcut'$q$), 'positive');
  perform pg_temp.sc('017 flag missing counts as off', pre || '"amount":50,"description":"taxi"}', 'cash shortcut is off');
  perform pg_temp.s('017 flag on', pg_temp.cnt($q$update settings set features = features || '{"cash_shortcut": true}'$q$), 'positive');
  -- input
  perform pg_temp.sc('017 extra key', pre || '"amount":50,"description":"taxi","bank":"CIB"}', 'unknown field');
  perform pg_temp.sc('017 extra key even with bad amount', pre || '"amount":0,"description":"taxi","x":1}', 'unknown field');
  perform pg_temp.sc('017 amount 0', pre || '"amount":0,"description":"taxi"}', capmsg);
  perform pg_temp.sc('017 amount "0.00"', pre || '"amount":"0.00","description":"taxi"}', capmsg);
  perform pg_temp.sc('017 amount 20000.01', pre || '"amount":20000.01,"description":"taxi"}', capmsg);
  perform pg_temp.sc('017 amount "20001"', pre || '"amount":"20001","description":"taxi"}', capmsg);
  perform pg_temp.sc('017 amount 99999.99', pre || '"amount":99999.99,"description":"taxi"}', capmsg);
  perform pg_temp.sc('017 amount negative', pre || '"amount":-5,"description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 amount 3 decimals', pre || '"amount":1.234,"description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 amount "1.234"', pre || '"amount":"1.234","description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 amount "5e1"', pre || '"amount":"5e1","description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 amount "abc"', pre || '"amount":"abc","description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 amount "1,5"', pre || '"amount":"1,5","description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 amount six digits', pre || '"amount":100000,"description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 amount true', pre || '"amount":true,"description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 amount null', pre || '"amount":null,"description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 amount missing', pre || '"description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 amount a list', pre || '"amount":[5],"description":"taxi"}', 'bad amount');
  perform pg_temp.sc('017 description empty', pre || '"amount":5,"description":""}', dmsg);
  perform pg_temp.sc('017 description blank', pre || '"amount":5,"description":"   "}', dmsg);
  perform pg_temp.sc('017 description 81 chars', pre || '"amount":5,"description":"' || repeat('d', 81) || '"}', dmsg);
  perform pg_temp.sc('017 description with a newline', pre || '"amount":5,"description":"a\nb"}', dmsg);
  perform pg_temp.sc('017 description with a tab', pre || '"amount":5,"description":"a\tb"}', dmsg);
  perform pg_temp.sc('017 description a number', pre || '"amount":5,"description":42}', 'bad description');
  perform pg_temp.sc('017 description null', pre || '"amount":5,"description":null}', 'bad description');
  perform pg_temp.sc('017 description missing', pre || '"amount":5}', 'bad description');
  perform pg_temp.s('017 every refusal wrote nothing', 'select (count(*) - (select c from n0))::int from transactions where source = ''manual''', 'zero');
  -- good calls (anon, with the made-up token)
  perform pg_temp.a('017 good call returns exactly {id, amount} (id manual:..., amount 50)', format($q$select (r ?& array['id','amount'] and (select count(*) from jsonb_object_keys(r)) = 2 and (r->>'id') ~ '^manual:[0-9a-f-]{36}$' and (r->>'amount')::numeric = 50)::int from (select public.add_cash_shortcut(%L::jsonb) r) z$q$, pre || '"amount":"50","description":"  zztest taxi2  "}'), 'positive');
  perform pg_temp.s('017 row: cash_expense, EGP, manual, bank cash, no account, merchant or rate, trimmed, today, spending category', $q$select count(*) from transactions t where t.description = 'zztest taxi2' and t.kind = 'cash_expense' and t.currency = 'EGP' and t.source = 'manual' and t.bank = 'cash' and t.account_id is null and t.merchant_id is null and t.fx_rate is null and t.fx_source is null and t.amount = 50.00 and t.id ~ '^manual:' and (t.occurred_at at time zone 'Africa/Cairo')::date = (now() at time zone 'Africa/Cairo')::date and exists (select 1 from categories c where c.id = t.category_override and c.type in ('expense','installment'))$q$, 'positive');
  perform pg_temp.s('017 exactly one row added so far', $q$select (count(*) - (select c from n0) = 1)::int from transactions where source = 'manual'$q$, 'positive');
  perform pg_temp.a('017 amount cap 20000 (number) ok', format($q$select count(*) from (select public.add_cash_shortcut(%L::jsonb)) z$q$, pre || '"amount":20000,"description":"zztest cap"}'), 'positive');
  perform pg_temp.a('017 amount 0.01 (string) ok', format($q$select count(*) from (select public.add_cash_shortcut(%L::jsonb)) z$q$, pre || '"amount":"0.01","description":"zztest cent"}'), 'positive');
  perform pg_temp.a('017 amount 12.5 (number) ok', format($q$select count(*) from (select public.add_cash_shortcut(%L::jsonb)) z$q$, pre || '"amount":12.5,"description":"zztest half"}'), 'positive');
  perform pg_temp.a('017 description of 80 chars ok', format($q$select count(*) from (select public.add_cash_shortcut(%L::jsonb)) z$q$, pre || '"amount":5,"description":"' || repeat('d', 80) || '"}'), 'positive');
  perform pg_temp.a('017 description of 1 char ok', format($q$select count(*) from (select public.add_cash_shortcut(%L::jsonb)) z$q$, pre || '"amount":5,"description":"z"}'), 'positive');
  perform pg_temp.a('017 a rule match gives its spending category', format($q$select count(*) from (select public.add_cash_shortcut(%L::jsonb)) z$q$, pre || '"amount":5,"description":"zztestrule lunch"}'), 'positive');
  perform pg_temp.a('017 a rule matching a non-spending category falls back', format($q$select count(*) from (select public.add_cash_shortcut(%L::jsonb)) z$q$, pre || '"amount":5,"description":"zztestinc pay"}'), 'positive');
  perform pg_temp.a('017 no rule match falls back', format($q$select count(*) from (select public.add_cash_shortcut(%L::jsonb)) z$q$, pre || '"amount":5,"description":"zztest nomatch"}'), 'positive');
  perform pg_temp.s('017 boundary rows have the exact amounts', $q$select (count(*) filter (where description = 'zztest cap' and amount = 20000.00) = 1 and count(*) filter (where description = 'zztest cent' and amount = 0.01) = 1 and count(*) filter (where description = 'zztest half' and amount = 12.50) = 1)::int from transactions where source = 'manual'$q$, 'positive');
  perform pg_temp.s('017 rule category = zz_test_a', $q$select count(*) from transactions where description = 'zztestrule lunch' and category_override = 'zz_test_a'$q$, 'positive');
  perform pg_temp.s('017 income rule falls back to uncategorised', $q$select count(*) from transactions where description = 'zztestinc pay' and category_override = 'uncategorised'$q$, 'positive');
  perform pg_temp.s('017 no rule falls back to uncategorised', $q$select count(*) from transactions where description = 'zztest nomatch' and category_override = 'uncategorised'$q$, 'positive');
  perform pg_temp.s('017 total added = 9 good calls', $q$select (count(*) - (select c from n0) = 9)::int from transactions where source = 'manual'$q$, 'positive');
  perform pg_temp.s('017 the new rows show in v_spending as cash', $q$select count(*) from v_spending where description = 'zztestrule lunch'$q$, 'positive');
  perform pg_temp.s('017 nothing else was granted: anon still has no table grant', $q$select (not exists (select 1 from information_schema.role_table_grants where grantee = 'anon' and table_schema = 'public' and table_name in ('transactions','settings','rules','categories')))::int$q$, 'positive');
end $$;
do $$
declare v_total int; v_fail int; v_report text;
begin
  select count(*), count(*) filter (where result <> 'PASS'), string_agg(format('%s %s %s', n, result, check_name)
    || case when result <> 'PASS' then ' -- ' || detail else '' end, E'\n' order by n) into v_total, v_fail, v_report from rls_results;
  raise exception E'RLS_CHECK REPORT: % of % PASS, % FAIL (transaction aborted, nothing saved)\n%\n%',
    v_total - v_fail, v_total, v_fail, current_setting('live_check.applied', true), v_report;
end $$;
rollback;
