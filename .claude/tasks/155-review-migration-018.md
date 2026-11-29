# 155 — Review migration 018, its tests and the parser change

- **Role:** reviewer
- **Complexity:** complex   → model: opus (constraints + ingest path: opus)
- **Status:** done (re-reviewed 2026-11-29 after 153 fix; no critical, no major; earlier major closed)
- **Depends on:** 152, 154
- **Can run in parallel with:** 157

## Goal
Review 152–154. Read-only.

## Context (read only these)
- mac-sync/parse.py diff, tests
- supabase/migrations/018_*.sql, supabase/tests/*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: ingest() changed only to store fee_egp (diff vs 011) and still accepts rows without it; (Manager amendment 2026-11-29: 156 requires "fee rows appear", which needs ingest() to store fee_egp; 018 is unapplied, so ingest() changes inside 018 only to accept fee_egp, with a diff vs 011 in the header; sync.py sends fee_egp.) totals change only as decided; no real data in tests.
- [ ] Findings graded.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

Reviewer, 2026-11-29. Read: 018_fee_kind.sql, 018_check.sql (63/63, rolled back, per manager), sync.py diff, 004/008/011/013/016/017 for context.
- Critical: none.
  - ingest(): diffed against 011 (lines 231-288). Only change is the fee_egp column and `nullif(x->>'fee_egp','')::numeric`. 008's fail-closed token check, security definer, `set search_path = public`, `revoke all ... from public, authenticated` and `grant execute ... to anon` are byte-identical. Rows without fee_egp give null, so older sync.py still works.
  - Grants: every transactions update/insert grant (003/004/011/013/016) is column-level, so fee_egp has none for anon or authenticated. Read comes from 003's table select under RLS. Anon gets nothing new.
  - v_monthly_totals: diffed against 004. Only change is the `e` CTE and two columns appended at the end. security_invoker is kept, and create or replace keeps the grant and v_month_rates. Totals do not change (the fee is not added to spent_egp).
  - 016/017: transactions_fee_egp needs source='sms', so manual, statement and cash-shortcut rows cannot carry a fee. 016's shape checks are not touched.
- Major: 018_fee_kind.sql:143-148 (with :57-59). There is no backfill. ingest() uses `on conflict (id) do nothing`, so charges already synced, including with `--full`, keep fee_egp null. Only fee SMS that arrive after 018 is applied get a fee. Task 156's "fee rows appear" can fail on current data. Fix (pick one): (a) add a one-off update to 018: `update transactions t set fee_egp = replace(substring(r.body from '(?i)admin fees? is EGP\s*([\d,]+(?:\.\d+)?)'),',','')::numeric from raw_sms r where r.id = t.id and t.source = 'sms' and t.kind = 'charge' and t.fee_egp is null and r.body ~* 'admin fees? is EGP'` (same regex as parse.py FEE; raw_sms.id = tx id = SMS guid; redact() leaves the fee text alone), plus one live test; or (b) the manager records that only new SMS get fees and changes 156's criterion.
- Minor: transactions_guard (016) does not freeze fee_egp on non-manual rows. That is fine: no role but the owner can write it. Do not add it, because freezing it would also block backfill (a).
- Minor: one bad fee_egp (negative or too large) raises and aborts the whole ingest batch. parse.py only sends values >= 0 from a bounded regex, so this is acceptable.
- No real data: test fixtures are ZZTEST and made-up amounts.

Re-review 2026-11-29 (after 153 backfill fix). Read: 018_fee_kind.sql ingest (:110-172), 018_check.sql backfill block, sync.py load/build/chunk loop, 016 transactions_guard.
- Earlier major (no backfill): closed. `on conflict (id) do update set fee_egp ... where fee_egp is null and excluded.fee_egp is not null and source = 'sms'` plus owner step `sync.py --full` fills old rows.
- Critical: none.
  - "cannot affect row a second time": Postgres raises it before the WHERE is checked, when a later copy hits a row this same statement already inserted or updated. So a payload with one tx_id twice would abort the batch. sync.py cannot send that: tx_id = message.guid (UNIQUE in chat.db), the handle join is on the handle primary key, build() appends at most one tx per row, and each chunk takes only tx whose id is in that chunk's sms ids. Header :70-71 records the limit. No `distinct on` needed.
  - Security: token check (:115-118) is unchanged and fail-closed (empty token or missing config row raises). The only new write a token holder gets is fee_egp on an sms row whose fee is null, bounded by transactions_fee_egp (>= 0) and numeric(12,2). That holder could already insert arbitrary rows. No new grants; revoke/grant unchanged.
  - Guard: 016 transactions_guard freezes the non-manual tuple without fee_egp, so the fill passes and nothing else can change (only fee_egp is in SET). The definer is the table owner and no migration forces RLS, so RLS does not block it.
- Minor: 018_check.sql has no test for a duplicate tx_id in one payload. Optional; a one-line `state:21000` assert would pin the documented limit.
- Minor: sync.py prints tx_added as "+N transactions", which now includes fee-filled rows. Cosmetic only.
- Tests: the backfill block covers fill, no overwrite (incl. other fee), no-fee/null re-ingest, other columns frozen, manual id clash, wrong token. Adequate. Not re-run by me; it needs the live DB (manager).
