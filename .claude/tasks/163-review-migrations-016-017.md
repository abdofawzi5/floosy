# 163 — Security review: migrations 016–017

- **Role:** reviewer
- **Complexity:** complex   → model: opus (token-gated RPC, RLS: opus)
- **Status:** done (reviewer, 2026-11-29): Approved, no critical or major findings
- **Depends on:** 162
- **Can run in parallel with:** 165, 169

## Goal
Review 016–017 and tests. Read-only.

## Context (read only these)
- supabase/migrations/016_*.sql, 017_*.sql, supabase/tests/*.sql
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Checked: token isolation (sync vs shortcut), fail-closed, definer hygiene, abuse limits (cap, length, one row), statement rows cannot bypass the guard, ingest() untouched.
- [ ] Findings graded; criticals to 160/161.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Editing.

## Result
Reviewer (opus), read-only. Reviewed supabase/migrations/016_statement_source.sql and 017_cash_shortcut.sql against live 003/004/011/012/013 and ingest(); live tests 016_017_check.sql 185/185 (rolled back, per manager).

Verdict: **Approved. No critical, no major.**

Checked and OK:
- Token isolation: 017 compares sha256(token) with private.config 'shortcut_token_sha256' (must be 64 hex), refuses empty token, missing/malformed hash, and the plaintext ingest_token. ingest() is not redefined by 016 or 017, so the shortcut token cannot call it. Token checked before the feature flag (no flag oracle). 'cash_shortcut' is an allowed key in 012 valid_features.
- Fail-closed: non-object p / non-string token -> 'bad token'; a null ingest_token makes the last OR term null, which does not raise wrongly. delete_statement_batch: coalesce(is_owner(), false), null batch raises.
- Definer hygiene: both definer functions set search_path = '' and schema-qualify everything; rule_category (001, search_path public) is only called, owner-defined rules. Grants: add_cash_shortcut revoked from public+authenticated, anon only; delete_statement_batch revoked from public+anon, authenticated only. transactions_guard stays invoker, revoked.
- Abuse limits: unknown keys refused; amount regex ^[0-9]{1,5}(\.[0-9]{1,2})?$ then 0 < amt <= 20000; description trimmed 1..80, no [[:cntrl:]]; exactly one insert, fixed kind/currency/source/bank, now(); category forced to a spending category or 'uncategorised' (passes manual_shape).
- Statement rows cannot bypass the guard: insert policy requires is_owner + source 'statement' + not future + fx_source null/manual; manual policy (011) still requires source 'manual', so policies cannot be mixed; guard sets bank from the account and id 'stmt:'||uuid (no grant on id); shape check ties statement_ref prefix to bank, requires batch, refuses declined/cash_expense; refs frozen on update; no delete policy, batch delete only. Guard diff vs 013 is exactly the 3 listed changes. Non-statement rows must keep refs null.
- Compatibility: manual_shape redefined as source <> 'manual' (same effect on sms rows); v_review still sms-only; ingest rows keep source sms and null refs; transaction_tags cascade on batch delete; no other FK to transactions.

Minor (no action required):
1. 016:134-138 owner_insert_statement does not require a spending category_override for charge/refund (011 owner_insert_manual does). A statement charge given an income category would drop out of v_spending. Optional fix: add the same exists(... type in ('expense','installment')) clause, or let the MCP tool validate it.
2. 017:91 [[:cntrl:]] does not catch Unicode format characters (e.g. bidi overrides U+202E) in the spoken description. Display-only risk; optional: also refuse \u200B-\u200F, \u202A-\u202E, \u2066-\u2069.
3. 017:47 no rate limit on the anon RPC; accepted and documented as a shortcut (256-bit token, rotate on leak).

Not checked: the live DB state itself (relied on the 185/185 run); 018/019 interactions beyond 018 header saying it leaves both 016 shapes unchanged.
