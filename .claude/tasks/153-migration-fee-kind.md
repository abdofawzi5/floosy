# 153 — Migration 018: fee kind (only if 151 decided a DB change)

- **Role:** executor
- **Complexity:** complex   → model: opus (constraints on bank data, views: opus)
- **Status:** done (migration written, NOT applied; ingest() gap closed by follow-up 2026-11-29)
- **Depends on:** 151, 160 (016 redefines transactions constraints)
- **Can run in parallel with:** 152

## Goal
Write `supabase/migrations/018_fee_kind.sql`: allow the fee kind in the transactions kind check and count it in views per the 151 decision.

## Context (read only these)
- supabase/migrations/004_cash_usd.sql (kind check), 011 (manual kinds), 016 (160)
- supabase/migrations/008_token_fail_closed.sql (ingest: confirm it needs no change)
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Header comment: what changes and why, manual steps (or none), and "ingest() is not changed" unless stated otherwise.
- [ ] RLS on every new table; owner-only policies with `(select public.is_owner())`; nothing granted to `anon`; column-level grants only for columns the web/MCP need.
- [ ] Only the new migration file is written. It is NOT applied (the apply task does that).
- [ ] Kind check extended; manual rows cannot use the fee kind unless the design says so.
- [ ] v_spending / v_monthly_totals include or exclude fees exactly as decided; a `fees_egp` column added to v_monthly_totals if the design needs it.
- [ ] ingest() changed only to store fee_egp (diff vs 011 in the header).  (Manager amendment 2026-11-29: 156 requires "fee rows appear", which needs ingest() to store fee_egp; 018 is unapplied, so ingest() changes inside 018 only to accept fee_egp, with a diff vs 011 in the header; sync.py sends fee_egp.)
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Web.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
Files: supabase/migrations/018_fee_kind.sql (new, not applied). Nothing else edited.
- Per 151: no `fee` kind; kind check, manual shape and statement shape (016) unchanged. New nullable `transactions.fee_egp numeric(12,2)`, check `fee_egp is null or (fee_egp >= 0 and source = 'sms')`, so manual and statement rows cannot carry a fee. No grants on it (nothing to anon or authenticated).
- `v_monthly_totals`: 004 body, same 17 columns in order, plus `fees_egp` and `fee_count` at the end (from public.transactions, Cairo month). Fee is NOT added to spend_amount/spent_egp (no double count). v_transactions/v_spending/v_monthly_summary unchanged; v_month_rates unaffected.
- Checked: SQL text only (no local Postgres): column list vs 004, 016 constraint names, 011 ingest body, grants in 003-016. Self-check queries and made-up behaviour checks for 154 in the file footer.
- **Task vs manager note:** the note said ingest() must accept fee_egp and sync.py must send it. The task says ingest() unchanged / stop and report, and does not list sync.py, so the task won: neither was changed. **Gap:** ingest() (011) inserts a fixed column list, so after 018 `fee_egp` stays null on every row and task 156's "fee rows appear" cannot pass. Needs a follow-up (sonnet+, security-sensitive): ingest() adds `nullif(x->>'fee_egp','')::numeric` to its insert (diff vs 011 in header, keep 008 token, definer, search_path, grants) plus sync.py ~L96 `'fee_egp': r.get('fee_egp')`. Could go into 018 itself since it is unapplied.

- **Follow-up 2026-11-29 (manager amendment, opus):** gap closed.
  - `supabase/migrations/018_fee_kind.sql`: header now says ingest() IS changed, with the exact diff vs 011. Added `create or replace function ingest(p jsonb)` after the column and view: 011 body verbatim (signature, security definer, `set search_path = public`, 008 fail-closed token, revoke and grant unchanged). Only change: the transactions insert adds `fee_egp` = `nullif(x->>'fee_egp','')::numeric`. Checked by `diff` of the two function blocks: only those 2 lines differ.
  - Constraint fit: ingest rows take source default 'sms' (004); parse.py sets fee_egp only on charge rows from an unsigned EGP regex (>= 0), else None, which goes as JSON null and lands as SQL null. Older sync payloads without the key give null.
  - `mac-sync/sync.py` build(): tx dict adds `'fee_egp': r.get('fee_egp')`.
  - Checks: `python3 -I -m unittest discover -s mac-sync/tests` ran 25 tests, OK. `python3 -I mac-sync/test_logos.py` OK. `python3 -I mac-sync/sync.py --dry-run` exit 0, 1 output line (not pasted).
  - Order: 016, 017, 018, 019 apply in number order. 019 only touches rules, so 018's ingest() stays the latest definition. Not applied. Needs a security review (sonnet+) of the ingest() change before 156 applies it.
- Follow-up fix 2026-11-29 (review 155 major): rows synced before 018 kept fee_egp null because ingest() used `on conflict (id) do nothing`.
  - Files: `supabase/migrations/018_fee_kind.sql` (only the transactions insert's conflict clause, plus header), `supabase/tests/live/018_check.sql` (re-embedded, 18 backfill checks in month 2001-05).
  - Change: `on conflict (id) do update set fee_egp = excluded.fee_egp where public.transactions.fee_egp is null and excluded.fee_egp is not null and public.transactions.source = 'sms'`. The extra `source = 'sms'` (beyond the manager's text) keeps the old do-nothing on a non-sms id clash instead of aborting the batch on transactions_fee_egp.
  - (a) row_count counts inserted plus updated rows, so tx_added now means "added or fee-filled"; sync.py only prints it (line 343). (b) guard: fee_egp not in the frozen tuple (013 live, 016); runs as definer owner, RLS not forced. (c) check holds, non-sms rows skipped. (d) diff of ingest vs 011 shows only the insert lines changed.
  - Limit (documented in header): do update errors if one payload holds the same tx_id twice; sync.py sends one tx per SMS guid.
  - Owner step added: after applying 018, run `python3 -I mac-sync/sync.py --full` once.
  - Checks: `check_embed.py 018_check.sql 018_fee_kind.sql` IDENTICAL. Live test not run (no DB access); manager runs it.

## Decided with the user (2026-11-29)
- Fees count in spending totals AND get their own card. If 150 finds no SMS that shows FX costs, show bank fees only and say so on the card.
