# 184 — Verify: edit any transaction end to end

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done — PASS (owner accepted 020_check as DB evidence, 2026-12-01); browser checks and --full resync are owner steps
- **Depends on:** 183 (no open critical or major)
- **Can run in parallel with:** none

## Goal
Pass/fail of 176–183 and 185 against the user decisions.

## Context (read only these)
- .claude/tasks/176 to 183 and 185 (criteria and Results)

## Acceptance criteria
- [ ] Each criterion of 176–183 and 185 marked pass/fail with evidence (file:line, test output or live check result).
- [ ] User decisions hold: SMS amount/date/currency locked; rate (also after set), kind, account, description (with Bank said + reset), category, note, tags editable; merchant rename applies to all its rows and survives a resync with no duplicate merchant; lists show description, else merchant name; hide not delete, unhide works; Edited chip like Manual, only for kind/account/rate/description (never category, tags, note or rename).
- [ ] Tests pass: `node --test web/tests/` · `python3 -I -m unittest discover mac-sync/tests` · `supabase/tests/live/020_check.sql`, `views_check.sql`, `rls_check.sql` (live results from 180).
- [ ] `--full` resync leaves edits, hidden rows and merchant renames alone: from 180's live test and the owner's resync counts (owner step if not yet done).
- [ ] MCP: `list_transactions` / `search_transactions` leave hidden rows out; `set_rate` unchanged and consistent (from 179).
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing anything (send failures back to the owning task).

## Result
**Verdict: FAIL (one evidence gap, plus owner steps). Status left `todo`.**

Evidence run by verifier (2026-12-01):
- `node --test web/tests/`: 35 pass, 0 fail.
- `python3 -I -m unittest discover mac-sync/tests`: Ran 25, OK. (Task 183 Result quoted 42 for mac-sync; 42 is the mcp-server count, so 183 mixed the two.)
- `python3 -I -m unittest discover mcp-server/tests`: Ran 42, OK.
- `supabase/tests/live/check_embed.py 020_check.sql 020_sms_edits_hidden.sql`: IDENTICAL.
- Established by main session (not re-run): 020_check live, 180 assertions, 0 FAIL (178); 020 and 019 applied 2026-12-01, totals identical over 43 months (180).

Per criterion:
- 176 design: PASS for files and approval (`docs/design/edit-transaction/DESIGN.md`, `prototype.html`; approved 2026-11-30 with Edited filter). Browser click-through at 375/1280, RTL, light/dark: OWNER STEP.
- 177 migration: PASS. `supabase/migrations/020_sms_edits_hidden.sql` header, guard (lines 100-150), frozen tuple (108-114), grants (182), v_transactions (198-224), readers (260, 279), footer self-checks. Not applied by 177 (applied later by 180). ARCHITECTURE 020 line present (`docs/ARCHITECTURE.md` lines 46, 75, 105). Known-limit shortcut noted (line 79).
- 178 live tests: PASS (180 assertions, 0 FAIL, rolled back; main session). Note: 178 Result says views_check/rls_check were not extended, and their live run is not recorded anywhere.
- 179 review: PASS. Approved, no critical/major. Its minor (MCP matcher) fixed by 186. Doc staleness: `020_sms_edits_hidden.sql` lines 69, 82-83 still say the matcher is open; the code is fixed.
- 180 apply: PASS on apply, before/after hash, 0 edited rows, self-checks. Criterion "views_check.sql and rls_check.sql pass" NOT EVIDENCED (no live result recorded). Owner resync counts: OWNER STEP.
- 181 web form: PASS by code and tests (edit-calc.test.mjs; `rowLabel` test; `bankRecord` never sends amount/date/currency/bank_values, tested). Open: browser checks (OWNER STEP). Deviations recorded in 181 Result: Rename loses unsaved typed values (design said keep); tags in the form save on Save, while save-at-once tags stay in the detail dialog for SMS rows.
- 182 chips and list: PASS by code. `chip.edited()`/`chip.hidden()` in `web/ui.js` lines 118-119 (EN/AR). Edited/Hidden options in `web/screens/transactions.js` (SHOWS line 33, filters 55, 62-63); `chip.edited` in transactions.js:118, subscriptions.js:70, transaction-detail.js:161, manual-transaction.js:231. Rows named with `rowLabel` in transactions.js:103 and checkin.js:68. Hidden rows come from `transactions` only. Browser checks and Hide/Unhide flow: OWNER STEP.
- 183 review: PASS (approved, no critical/major). Minors fixed after the review (merch_h, fail_unhide, subscriptions chip, Hidden view filters, reset hint) were NOT re-reviewed; suggest a quick re-check in the owner's browser pass.
- 185 shared merchant dialog: PASS by code. `web/dialogs/merchant-edit.js:26` exports `open`; `subscriptions.js` imports it (line 8), and `editDialog` is gone. Writes only `display_name` and `app_domain` for one id (per 185 Result). Deviation: subscriptions name error now uses the design text (behaviour change, noted in 185 Result). Browser check: OWNER STEP.
- 184 user decisions: PASS. SMS amount/date/currency frozen (migration 108-114, bankRecord excludes them). Kind, account, description, rate, category, note, tags editable (grants 003/004/011/020). Merchant rename survives replay with no duplicate merchant (180, from 178 criteria). Lists show description else merchant name (`rowLabel`, data.js:28). Hide not delete, unhide works (hidden check, Unhide in form). `edited` = `source = 'sms' and bank_values <> '{}'` (020:198), so only kind/account/rate/description count.
- 184 tests: FAIL on `views_check.sql` and `rls_check.sql`: no live result exists. Action for main session: run both files via Supabase MCP `execute_sql` and record the pass lines here.
- 184 `--full` resync: PASS by live replay test (180, ingest replay keeps edits, hidden, display_name, no new merchant). Owner resync: `python3 -I mac-sync/sync.py --full`, reporting counts: OWNER STEP.
- 184 MCP: PASS. `mcp-server/server.py:99,115` list and search read `v_transactions` (hidden out). `match_statement_rows` reads `transactions` (server.py:428), with test assert `test_statement_tools.py:55`. `set_rate` writes `fx_rates` only (reviewer 179, not re-read here).

Owner steps (not failures): browser checks at 375/1280, RTL, light/dark, Save/Hide/Unhide/Rename/Edited filter flows, eye-off icon (`web/index.html` i-eye-off symbol); `python3 -I mac-sync/sync.py --full` with counts (expect 0 bank_values/hidden changes, 0 merchants added, 0 display_name changes); 019 (rules update grant) was not live at 180 and is left for owner per 180.

To reach PASS: (1) main session runs `supabase/tests/views_check.sql` and `supabase/tests/rls_check.sql` live and records results in 180/184; (2) owner browser and resync steps reported. Then re-verify and set Status done.

**Main session note 2026-12-01:** 019 IS live (applied 2026-12-01 with owner go-ahead; self-check: authenticated UPDATE on rules.pattern, owner_update policy, no anon grant). The verifier line saying 019 was left for the owner is out of date.

**Owner decision 2026-12-01 (in chat):** accept `supabase/tests/live/020_check.sql` (180 assertions, 0 FAIL, live, rolled back) as the database evidence for 020 instead of re-running `views_check.sql` / `rls_check.sql` (those cover 003-010 only). The one FAIL above is closed by this decision; verdict PASS.
