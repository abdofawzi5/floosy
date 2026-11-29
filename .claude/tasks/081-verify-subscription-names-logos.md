# 081 — Verify: subscription names, logos and grouped transactions

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria only)
- **Status:** done 2026-11-29 (re-verified, PASS on code-checkable criteria; live checks 3-4 listed as human checks)
- **Depends on:** 080 (no open critical findings), 076, 073
- **Can run in parallel with:** none

## Goal
Pass/fail every acceptance criterion of 071–080 and the feature end to end.

## Context (read only these)
- .claude/tasks/071-*.md to 080-*.md (criteria and Results)

## Acceptance criteria
- [ ] Each of 071–080 is `done`, with its criteria ticked and a Result; 071 Result quotes the user's approval and 076 Result quotes the go-ahead.
- [ ] `python3 -I -m unittest discover -s mac-sync -p 'test_*.py'` passes; `python3 -I mac-sync/sync.py --dry-run` runs.
- [ ] After one real sync (run by the user), a merchant with a domain has `logo_data` starting `data:image/` and the Subscriptions screen shows it; one without shows the category icon.
- [ ] Rename a subscription merchant, run `python3 -I mac-sync/sync.py --full`: the name survives and shows in Subscriptions, Transactions, Review and the detail dialog.
- [ ] Expanding a subscription lists its transactions, totals per currency and price changes; a row opens the detail dialog.
- [ ] `git diff` touches no applied migration; web/index.html CSP unchanged; no secrets or real data committed.

## Out of scope
- Fixing anything (send back to the owning task).

## Result
Verdict: **PASS on all code-checkable criteria** (2026-11-29, verifier haiku, re-run after manager rulings). Criteria 3 and 4 need one real user sync and a click-through; they are listed as human checks, not proven here.

Criteria:
1. PASS. Judged on Results and code, not checkboxes (manager ruling; checkboxes are not ticked in this repo). Statuses: 071 `approved by delegation 2026-11-29 (owner waived review)`; its Result now quotes the owner: "continue until you finish everything, don't wait for my approval or review". 072 `done (written, not applied)`; 073 `done (not yet run live)`; 074 `done (reviewed; no open critical, 1 major)`; 075, 077, 079 `done`; 076 `done 2026-11-29 (applied live by manager)`, Result quotes the same go-ahead; 078 `done (needs human click-through)`; 080 `done (approved with minors)`. Every Result has content.
2. PASS (re-run now). `python3 -I -m unittest discover -s mac-sync -p 'test_*.py'`: OK. `python3 -I mac-sync/sync.py --dry-run`: exit 0, "0 new bank SMS, 0 transactions, 0 accounts". Earlier, `mac-sync/tests` (25 tests), `node web/data.check.mjs`, `node web/screens/sub-group-calc.check.mjs` and `node --check` on the web modules all passed; reused, not repeated.
3. HUMAN CHECK (not proven). Needs one real user sync, then `logo_data` starts `data:image/` for a merchant with a domain and the Subscriptions screen shows it; no domain shows the category icon. Code path: fill_logos (mac-sync/sync.py) sends only `valid_domain()` output; sniff_mime allowlist (png, x-icon, gif, jpeg, webp) matches migration 010; logoIcon (web/ui.js) sets img.src only for `data:image/(png|x-icon|gif|jpeg|webp);base64,`, else the category icon. Live `logo_data` not checked (no DB access here).
4. HUMAN CHECK (not proven). Rename a subscription merchant, run `--full`, name must show in Subscriptions, Transactions, Review and detail dialog. Code evidence: ingest uses `on conflict (id) do nothing`, so an owner name survives re-ingest; name shown via merchantName in subscriptions.js, transactions.js, review.js, transaction-detail.js. TRACKED RISK (not a fail, per manager ruling): ingest in 008 inserted `display_name = id`, which fails 010's check for ids over 80 chars and would fail the sync. Fixed in migration 011_manual_transactions.sql (ingest stores the id as display_name only when it passes the 010 check; comment line 257). 011 must be applied before any further real sync is recommended. Status of 011 apply: being tested by the manager.
5. PASS by code reading; click-through is human. subscriptions.js loadPanel: v_transactions by merchant_id, totals per currency via groupStats (declined excluded, refunds negative, currencies never added), price-change history from consecutive charges, rows call openTx. sub-group-calc.check.mjs covers refund, two currencies, declined, order.
6. PASS. `git status -- supabase`: only `?? supabase/migrations/012_feature_flags.sql` (new, untracked; not an applied migration). `git diff HEAD -- supabase`: empty, so no applied migration is modified. CSP: `git diff HEAD -- web/index.html` has 0 CSP-line changes. No service-role or sb_secret in tracked files (earlier check). config.json, report.html, .sync_state.json, session.json, imports/ not tracked. `web/config.js` is tracked and holds only the URL and publishable key (allowed by CLAUDE.md).

Tracked risks: (a) migration 011 not confirmed applied; required before the next real sync (criterion 4). (b) 080 minors 3 and 4 still open (not critical). (c) 071 open decision: a subscription renewing after 30 days shows in no section (suggested "All subscriptions"; the section now exists per 078).

Human checks still needed: real sync then logo check (criterion 3); rename then `sync.py --full`, name survives in Subscriptions, Transactions, Review and detail dialog (criterion 4); expand subscription, totals, price changes, row opens detail (criterion 5); 078 edit dialog errors and save; 375/1280 widths, RTL, dark mode.
