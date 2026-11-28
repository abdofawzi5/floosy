# Work log

Append-only. Not read automatically — see CLAUDE.md → Logs.
Newest entries are at the bottom: `tail -n 40 .claude/logs/WORKLOG.md`.

## 2026-11-28 02:22 — project-init
- Mode: existing
- Installed: superpowers, ponytail, caveman, claude-mem, ui-ux-pro-max (plugins); serena (MCP); grill-me (skill); graphify (CLI); uv via brew
- Files: CLAUDE.md, docs/ARCHITECTURE.md, docs/design/, .claude/agents/*, .claude/skills/{code-quality,ui-ux-first}, .claude/tasks/_TEMPLATE.md, .claude/logs/WORKLOG.md, .gitignore

## 2026-11-28 02:22 — main — Supabase setup
- Did: created Supabase project Floosy (samakrgrdarewmzlondm, eu-central-1, $0); applied 001_schema + 002_tighten_function_access; new ingest token; full sync.
- Result: 5595 SMS, 5012 transactions, 880 merchants (468 auto-categorised, 412 to review), 37 recurring charges (18 active).
- Next: categorise v_review merchants; schedule sync (launchd); mobile app later.

## 2026-11-28 15:19 — planner — dashboard MVP plan
- Did: wrote tasks 001-013 (RLS migration 003, RLS tests, security review, design prototype, web skeleton+login, 4 screens, calc tests, deploy, web review, verify).
- Result: stack = static HTML + ES modules + vendored supabase-js, no build; found rules_changed() would fail for authenticated (reapply_rules execute revoked in 002), fix planned in 001.
- Next: run 001 (opus) and 004 (designer) in parallel; user approves design and migration apply.

## 2026-11-28 15:29 — executor — 001-owner-auth-rls-migration
- Did: wrote supabase/migrations/003_owner_rls.sql (is_owner, revoke/grant, owner-only RLS policies, rules_changed security definer).
- Result: file written, not applied; SQL not executed locally (no Postgres available).
- Next: user approves apply_migration, then run role tests, sync and get_advisors.

## 2026-11-28 15:31 — designer — 004 dashboard design
- Did: DESIGN.md, README.md, prototype.html/css in docs/design/dashboard/
- Result: awaiting user approval
- Next: user reviews prototype; then record approval and unblock 005+

## 2026-11-28 15:35 — tester — 002-rls-tests
- Did: wrote supabase/tests/rls_check.sql (begin/rollback, 003 copy applied only if not live, fake data, ~87 role checks, report via final raise exception).
- Result: script written, not run (no DB access); sync.py --dry-run ok.
- Next: main session runs it via execute_sql, records the report in the task Result.

## 2026-11-28 15:37 — main — 002-rls-tests run
- Did: ran supabase/tests/rls_check.sql on live DB inside a transaction that was aborted, nothing saved.
- Result: 85/87 pass; 2 fails were a test typo (fixed); subscriptions check rerun alone and passed. Migration 003 is still not applied.
- Next: 003 review of the migration (reviewer, sonnet+), then the user approves apply_migration.

## 2026-11-28 15:53 — reviewer — 003-review-rls-migration
- Did: read-only security review of 003_owner_rls.sql against 001/002, rls_check.sql and sync.py.
- Result: approve to apply; 0 critical, 2 major (default privileges on future objects in public; ingest token check fails open if the config row is missing, note only), 6 minor.
- Next: manager decides whether to fold the default-privileges revokes into 003 before apply; rerun rls_check.sql after apply.

## 2026-11-28 15:56 — executor — 003 review fixes
- Did: M1 default privileges, sequences revoke, merchants_categorise revoke, header steps in 003; synced rls_check.sql + 6 new checks
- Result: not run (no DB access); 003 not live
- Next: apply 003, run rls_check.sql

## 2026-11-28 15:57 — executor — 003 review fix
- Did: added global default revoke of function EXECUTE from PUBLIC in 003 and rls_check.sql
- Result: not applied; live rolled-back test showed ACL ok
- Next: apply 003, rerun rls_check

## 2026-11-28 15:58 — main — 003 fixes retest
- Did: reran rls_check.sql (93 checks) with review fixes in 003, live DB, rolled back.
- Result: 93/93 pass. First retest found per-schema revoke left new functions executable via PUBLIC; global default revoke added and fixed it. 003 still not applied.
- Next: user approves apply_migration + manual owner steps; then task 005 after design approval.

## 2026-11-28 16:02 — main — 003 applied
- Did: applied 003_owner_rls to live DB; reran rls_check (live state, rolled back); ran security advisor.
- Result: 93/93 pass; advisor 3 WARN, all intended. Dashboard login denied until owner steps done.
- Next: user disables sign-ups + anonymous sign-ins, creates owner user, inserts owner_uid.

## 2026-11-28 16:09 — designer — 011 brand identity
- Did: brand-guidelines.md, 3 logo concepts (coin, Arabic letterform, abstract), README
- Result: awaiting user pick/approval; no production code touched
- Next: user picks concept, then record approval, run token sync

## 2026-11-28 16:11 — main — 011 brand approval + token sync
- Did: user approved logo concept B (Faa); recorded in brand-guidelines, brand README, task 011. Reformatted the Quick Reference colour rows so sync-brand-to-tokens.cjs can parse them; ran it; fixed the hardcoded brand name in the JSON.
- Result: assets/design-tokens.json/.css hold primary/secondary/accent primitive scales (50–900) only. Semantic, neutral, dark-theme and component tokens are empty; the generated scales do not match the hand-picked hover/tint values in the guidelines.
- Next: build full semantic tokens from docs/brand-guidelines.md when the web app needs them; update the dashboard design to the new palette.

## 2026-11-28 16:13 — executor (haiku) — 012 brand tokens
- Did: added semantic, semantic-dark, typography, component and spacing tokens to assets/design-tokens.json; filled and extended assets/design-tokens.css (light :root, dark via prefers-color-scheme and data-theme, header comment replaced).
- Result: JSON check passes; all 18 guideline hex values present in both files; primitive scales unchanged. Criteria 1-4 pass.
- Next: review of token naming choices (button min-height prefix, size token names); decide whether to run a verifier.

## 2026-11-28 16:34 — designer — 013 dashboard redesign
- Did: new DESIGN.md, prototype.html/css, README for the full redesign (EN/AR RTL, light/dark, manual cash, USD rate rows); tested headless at 375/1280
- Result: awaiting user approval; not approved
- Next: user reviews prototype and answers README open questions; planner re-plans build tasks 005-010 after approval

## 2026-11-28 17:13 — designer — 014 dashboard charts, Settings, categories, tags
- Did: extended the dashboard prototype and DESIGN/README: 4 Overview charts, Settings (currency+rates, categories, tags), tags on transactions with category inheritance.
- Result: ready for user review, NOT approved. Checked headless 375/1280, EN/AR, light/dark.
- Next: user approves or requests changes; then planner re-plans build tasks. Open questions in docs/design/dashboard/README.md (8-20).

## 2026-11-28 17:14 — main — 013/014 dashboard approval
- Did: user approved dashboard redesign (013) and charts/settings/tags (014).
- Result: design in docs/design/dashboard/ is final for MVP; open questions in README still unanswered, assumptions stand.
- Next: planner re-plans build tasks 005-010 plus migrations from DESIGN.md "Data changes needed".

## 2026-11-28 17:24 — planner — dashboard build plan (013/014 approved)
- Did: planned the build as tasks 015-042: migrations 004-006 (cash rows, ATM out of spending, USD fx columns, categories/tags, settings, fx_rates), RLS/view tests, DB review, apply, docs, tokens, web skeleton, UI kit, shared data, one task per screen/dialog/chart group, web tests, web review, deploy, verify; conditional 041/042 for SMS rate in ingest().
- Result: old 005-010, 011-deploy, 012-review-web-app, 013-verify marked superseded. No code or migration written.
- Next: user answers blocking questions (rate source, pending USD, outgoing transfers, cash EGP only, many tags, missing-month rate, budgets converted); then run 015, 023 (parallel), 024 after 023.

## 2026-11-28 17:32 — planner — re-plan after user answers (rates, budgets)
- Did: applied the 2026-11-28 answers. Rate source: SMS has no rate, so rates come from a keyless online API (fawazahmed0 currency-api on jsDelivr, pages.dev mirror as fallback; Frankfurter has no EGP), fetched by the Mac sync. fx_source is api|manual. Added 043 (migration 007, token-gated rate RPCs), 044 (sync.py fetch + tests), 045/046 (migration 008, token check fails closed, plus review), 047 (designer: budget field, rate labels). Updated 015-022, 032, 035-037, 040. Marked 041/042 superseded. Budgets are owner-editable (016).
- Result: task files only; no code or migrations.
- Next: run 015, 023, 045, 047 in parallel; 047 needs user approval before 036.

## 2026-11-28 17:35 — executor — 023 tokens light/dark palette
- Did: light block, dark semantic hex, palette + chart-gray/other in css/json/brand-guidelines
- Result: done; light chart-other 2.77:1 (<3:1)
- Next: 024+

## 2026-11-28 17:35 — executor — 045 migration 008 token fail closed
- Did: wrote supabase/migrations/008_token_fail_closed.sql (ingest + merchant_categories, only the token check changed, grants restated).
- Result: body diff vs 001 = token line only; sync dry-run OK; not applied, SQL not parsed locally (no postgres).
- Next: 046 review, then 021 apply, 018 tests.

## 2026-11-28 17:36 — executor — 015 migration 004 cash/usd
- Did: wrote supabase/migrations/004_cash_usd.sql (source/description/fx cols, amount_egp + sms_id generated, checks, guard trigger, grants, insert/delete policies, 4 views rebuilt).
- Result: not applied; 001-003 untouched; dry-run ok; SQL not parsed (no local pg).
- Next: 018 rolled-back run + RLS tests; confirm FK on generated col and default constraint names live.

## 2026-11-28 17:36 — executor — 023 follow-up
- Did: chart-other light -> #869390 (3.19/3.01); headless Chrome confirmed data-theme=light beats dark media
- Result: done

## 2026-11-28 17:41 — designer — 047 budget field and rate-source labels
- Did: added optional "Monthly budget (EGP)" to the category dialog (inline errors, live preview) and budget line to Settings category rows; renamed rate sources to "Online rate" / "By hand" (EN/AR); updated DESIGN.md (USD, Settings, data items, a11y) and README (Q1, Q9 partly, Q12 answered). Checked 375/1280, EN/AR, light/dark in headless Chrome.
- Result: awaiting user approval (not approved). Not marked answered: README Q2-4, 8, 11, 13, 16 (no answer in task brief). Keyboard run and AA measurement for new text not done.
- Next: user reviews docs/design/dashboard/prototype.html; after approval record date in DESIGN.md and task 047; then 022 and 036.

## 2026-11-28 17:45 — executor — 017 migration 006 settings/fx_rates
- Did: wrote supabase/migrations/006_settings_fx_rates.sql (settings, fx_rates keyed by currency, v_month_rates); not applied
- Result: written; live checks deferred to 018/021
- Next: 018, 019, 020

## 2026-11-28 17:47 — executor — 016 migration 005 categories/tags
- Did: wrote supabase/migrations/005_categories_tags.sql (category EN/AR/icon/colour/disabled/budget check, tags, transaction_tags, category_tags, set_category_tag RPC, v_transactions tag arrays).
- Result: written, not applied; checked by reading only (no local Postgres).
- Next: native Arabic review of names; 018/019 tests; 020 review; 021 apply.

## 2026-11-28 17:50 — executor — 024 web skeleton, login, shell
- Did: built web/ (static ES modules, vendored supabase-js + Plex fonts, CSP, hash router, EN/AR, light/dark, magic-link login with PKCE, stubs), updated ARCHITECTURE.md.
- Result: checked headless at 375/1280, EN/AR, light/dark with mocked Supabase; no /rest calls signed out. Live magic link not tested: config.js has a publishable-key placeholder.
- Next: user pastes publishable key and adds redirect URLs; then 025+.

## 2026-11-28 17:53 — executor — 043 migration 007 fx sync RPCs
- Did: wrote supabase/migrations/007_fx_sync_rpcs.sql: pending_fx_dates(token) -> (currency, day), set_fx_rates(p) -> {rows_filled, months_set}; fail-closed token; any foreign currency (relaxed 004 transactions_fx_usd_only to foreign-only).
- Result: written, not applied, not run (no local Postgres). Gap: v_monthly_totals card/usd split ignores non-USD foreign rows.
- Next: 044 fetch code, 018 RLS tests, 020 review, 021 apply.

## 2026-11-28 17:55 — executor — 025 web UI kit
- Did: added web/format.js, icons.js, ui.js (formatting, Cairo dates, largest remainder, icons from sprite, chips, dialog, states, month picker, switch, segmented).
- Result: Node assert self-check passes (cairoNoon summer/winter, largestRemainder, money); headless Chrome EN/AR light/dark 375/1280 no errors, focus return and Esc checked.
- Next: 026 and screen tasks can import these.

## 2026-11-28 17:55 — executor — 048 foreign currency totals
- Did: edited unapplied 004/006/007 in place: foreign_egp/foreign_count/foreign_pending_count, foreign_pending jsonb per currency, salary/card repayments EGP-only, fx check moved to 004, numeric(18,8), 007 round 8; updated 015/017/019/021/028/043 tasks and DESIGN.md names.
- Result: written, not applied, not run (no local Postgres).
- Next: 018/019 tests, 020 review, 021 apply.

## 2026-11-28 17:58 — executor — 044 sync fetch FX rates
- Did: fill_rates in sync.py (any currency, CDN+mirror, skips if 007 absent) + tests/test_fx.py
- Result: 11 tests pass, dry run OK, live DB not touched
- Next: apply 007, then try a real sync

## 2026-11-28 17:58 — executor — 044 follow-up
- Did: validate pending_fx_dates rows, non-list reply test
- Result: 13 tests pass

## 2026-11-28 17:59 — executor — 034 web subscriptions
- Did: built web/screens/subscriptions.js (cost per currency, attention, price rises, 7/30-day renewals, states).
- Result: checked headless Chrome EN/AR light/dark 375+1280, mocked data; split() node-checked.
- Next: 037 tests, 038 review.

## 2026-11-28 18:04 — tester — 018 rls-tests-004-006
- Did: extended supabase/tests/rls_check.sql: 004-008 embedded verbatim (skip when live), raises/P0001 expectation, checks for anon/non-owner/owner on new tables, guard, fx, categories, tags, set_category_tag modes, settings/fx_rates, 007 RPCs, 008 missing token.
- Result: written, NOT run (no Supabase MCP or local DB in tester). Pre-check, run and persistence SQL are in the task Result. 3 spec mismatches noted (budget grant, fx_rates currency, atomicity).
- Next: main session runs the 3 steps via execute_sql and records X of Y PASS; failures go to executor.

## 2026-11-28 18:17 — main — 018 live run
- Did: ran the pre-checks and persistence check via MCP; the user ran rls_check.sql in the SQL editor.
- Result: 247/247 PASS, nothing persisted. No owner_uid row and no auth users yet (001 manual steps pending).
- Next: 019 view checks (same self-reporting harness), then 020 review.

## 2026-11-28 18:19 — tester — 019 view checks
- Did: wrote supabase/tests/views_check.sql (51 checks, migrations 003-008 embedded with live guards, ZZTEST data in 2000-01..05, always raises VIEWS_CHECK REPORT then rollback).
- Result: written, not run; statically checked (dollar quotes balanced, one begin/rollback, no commit, 004-008 embeds equal files, 003 equal minus comments).
- Next: user pastes into Supabase SQL editor and reports the VIEWS_CHECK REPORT line.

## 2026-11-28 18:25 — main — 019 live run
- Did: the user ran views_check.sql; main ran the persistence check.
- Result: 50/50 PASS, nothing persisted.
- Next: 020 security review of 004-008 + sync.py fetch, and 046 review of 008.

## 2026-11-28 18:27 — reviewer — 046 review migration 008 token fail-closed
- Did: diffed 008 vs 001/002, checked grants, definer, search_path, null/empty handling, overloads, sync.py request shape, and test embedding.
- Result: approved, 0 critical, 0 major, 4 minor (search_path public pre-existing, non-constant-time compare, missing empty-token tests for ingest/merchant_categories, header wording).
- Next: apply 008; empty-token tests and search_path hardening in later tasks.

## 2026-11-28 18:29 — reviewer — 020 review migrations 004-007 + rate fetch
- Did: read-only security/correctness review of 004-007, sync.py fill_rates, test_fx.py (13 tests pass).
- Result: approve to apply; 0 critical/high, 4 medium (pre-2024-03-02 rates never available, HTTPException escapes fill_rates, no fetch time budget, name_ar policy UX), 12 low.
- Next: 021 may run after the 018 pre-check (budgets_le_zero = 0, token_row_ok); file follow-ups for mediums.

## 2026-11-28 18:32 — executor — 050 sync review fixes
- Did: fixed 020 findings #1,#2,#3,#5,#6,#7 in sync.py rate fetch + tests
- Result: 20 tests OK, dry run OK
- Next: review/verify

## 2026-11-28 18:33 — executor — 049 fix review findings migrations
- Did: edited 004/005/007 in place for 020 findings #1,#4,#8-#11,#13-#16; docs/tasks 028/030/036, DESIGN.md, ARCHITECTURE updated.
- Result: done by reading; no DB call, SQL not executed (no local Postgres).
- Next: 051 re-sync tests and cover the listed behaviour changes.

## 2026-11-28 18:39 — tester — 051 resync tests after fixes
- Did: re-embedded 004/005/007 in rls_check.sql and views_check.sql (script-checked equal to migrations); inverted 3 pending_fx_dates checks for api_first_day, renamed summary foreign_egp check to foreign_net_egp; added 37 rls and 29 views checks for the 049 behaviour changes and the 2 empty-token cases from 046.
- Result: written, not run. Expected 284 rls checks, 79 views checks. Dollar quotes, begin/rollback structure and embeds pass the static script.
- Next: user runs both files in the Supabase SQL editor and reports the REPORT lines.

## 2026-11-28 18:53 — manager — owner setup
- Did: user created the one Auth user (confirmed, not anonymous); owner_uid stored in private.config.
- Result: 1 owner row, matches the only user, lowercase. Sign-up settings not checkable by SQL.
- Next: 021 apply 004-008 after user go-ahead.

## 2026-11-28 18:56 — manager — 021 apply 004-008
- Did: applied 004-008 live via apply_migration after user go-ahead; md5 of stored text equals each file.
- Result: counts consistent (rate_pending 161 = foreign minus declined); advisors no errors, only by-design warnings.
- Next: user re-runs rls_check/views_check on live state, then runs sync to fill rates.

## 2026-11-28 18:58 — manager — 021 live re-run
- Did: user ran rls_check and views_check against live 004-008.
- Result: 284/284 and 79/79 PASS; nothing persisted.
- Next: user runs sync to fill rates.

## 2026-11-28 18:59 — manager — 021 done
- Did: user ran sync after applying 004-008.
- Result: 150/150 pending dates filled; 32 pre-2024-03-02 rows stay pending (hand rate); 10 early months have no USD rate.
- Next: commit; publishable key into web/config.js; remaining web tasks.

## 2026-11-28 19:19 — executor — 026
- Did: added web/data.js (cached shared lookups, pickers, disabled rules).
- Result: all criteria met by reading; node --check run; not run live.
- Next: screens (022, 034) use it.

## 2026-11-28 19:24 — executor — 033
- Did: rewrote web/screens/review.js (assign, bulk, rule) and appended review CSS.
- Result: node --check ok; not browser/live tested.
- Next: verify in browser; categoryChip name_en vs name mismatch in ui.js.

## 2026-11-28 19:24 — executor — 027
- Did: built web/dialogs/cash-expense.js (add/edit/delete cash expense dialog)
- Result: node --check ok; not run live/in browser
- Next: tester/verifier check live + EN/AR + sheet/modal

## 2026-11-28 19:24 — executor — 035
- Did: settings screen (appearance, default currency, USD rates table + rate dialog), catalog stub
- Result: node --check ok; not run in browser
- Next: 036 fills settings-catalog.js; browser check

## 2026-11-28 19:25 — executor — 031
- Did: built transactions list screen (server-side filters, paging, tag sum, row states)
- Result: node --check ok; not run in browser
- Next: 032 detail dialog; review; ui.js tagChip name_en vs name

## 2026-11-28 19:25 — executor — 028
- Did: Overview screen (hero, salary, left, notices, What counts, Money moving, USD conversion), overview-calc.js with self-check, chart stubs and two mount slots.
- Result: node --check ok, calc self-check passes; no live checks (browser, real data) done.
- Next: 029/030 fill the chart stubs; verifier checks criteria in browser.

## 2026-11-28 19:26 — manager — wave 027/028/031/033/035
- Did: 5 executors in parallel; then fixed ui.js chip names (name not name_en) and overview pending link (show=pend).
- Result: all files pass node --check; nothing run in a browser yet.
- Next: user tries screens in browser; then 029, 030, 032, 036.

## 2026-11-29 00:13 — executor — 030 web overview category charts
- Did: category bars + donut renderer and pure calc file
- Result: node --check and selfCheck pass; not browser-tested
- Next: tester/verifier in a browser

## 2026-11-29 00:13 — executor — 029 web overview trend charts
- Did: pace + 6-month SVG charts, pure calc with selfCheck
- Result: node --check + selfCheck pass; not browser-tested
- Next: tester/verifier in browser

## 2026-11-29 00:14 — executor — 036 web settings categories/tags
- Did: filled web/screens/settings-catalog.js (categories, tags, dialogs, budget field, past/future tag question).
- Result: node --check ok; not browser-tested.
- Next: tester/verifier in a browser (EN/AR, light/dark, 375/1280).

## 2026-11-29 00:14 — manager — wave 3 (029, 030, 036)
- Did: ran three sonnet executors in parallel; integration check.
- Result: node --check and both selfChecks pass; no new CSS; not browser-tested; not committed.
- Next: user browser test, then 032.

## 2026-11-29 00:26 — planner — custom colours for categories and tags
- Did: wrote tasks 052-059 (design, migration 009, web helpers, test scripts, review, apply, dialogs, verify); edited 022 Depends on.
- Result: color stays required as fallback preset, so no policy change expected in 005 (053 re-checks). Apply (057) needs user go-ahead.
- Next: run 052, 053, 054 in parallel; user approves 052 before 058.

## 2026-11-29 00:30 — planner — icon library + picker added to custom-colour plan (052-062)
- Did: extended 052-059 in place (migration 009 renamed 009_custom_colors_icons.sql: also drops categories.icon 16-name check for ^[a-z0-9-]{1,48}$); added 060 (vendored Lucide + render path), 061 (picker component), 062 (review); 058 now wires picker; 022 depends on all. Renamed task files 052, 053, 058.
- Result: all todo, nothing built.
- Next: 052 design, user approval, then 060/061/062 and 058.

## 2026-11-29 00:32 — planner — dropdown tasks 063-070
- Did: planned searchable combobox (design, component, 4 swap tasks, review, verify); 022 and 032 deps updated.
- Result: tasks 063-070 written.
- Next: designer runs 063; user approves before 064.

## 2026-11-29 00:33 — manager — rules
- Did: added one-component-per-UI-element rule to CLAUDE.md and code-quality skill; planned dropdown tasks 063–070; 038 audits existing duplicates.
- Result: rule in effect for all agents.
- Next: user browser test of wave 3.

## 2026-11-29 00:43 — planner — subscription names, logos, grouped transactions
- Did: planned tasks 071-081 (design, migration 010, live tests, review, sync logo step, apply, merchantName helper, subscriptions screen, names elsewhere, security review, verify). Added 071-081 to 022 Depends on.
- Result: 11 task files in .claude/tasks/. Icon service: DuckDuckGo ip3, domain only, raster only, 20 KB cap.
- Next: 071 designer (user approval) and 072 executor (opus) can start now.

## 2026-11-29 00:57 — planner — manual transactions + Review merchant groups
- Did: wrote tasks 082-091 (Feature A: any manual transaction, migration 011, v_manual_duplicates, shared dialog, duplicate warning) and 092-096 (Feature B: client-only merchant grouping in Review); added 082-096 to 022 Depends on.
- Result: designs 082 and 092 first, need user approval; 086 needs explicit user go-ahead to apply 011.
- Next: run 082 and 092 (designer, sonnet) in parallel.

## 2026-11-29 01:07 — planner — update 082–091 (manual transactions) with user decisions 2026-11-29
- Did: dropped duplicate warning (089 dropped; v_manual_duplicates, prefs keep-both, Review section, marker removed); 083 now redefines pending_fx_dates/set_fx_rates to skip manual non-USD rows (007 security kept), allows optional merchant (FK), category required on spending kinds only, redefines v_review to SMS rows only; 084/085/086 test and review that; 087 adds optional merchant and shared tag chips (now depends on 032); 090/091 simplified; 022, 094, 096 deps fixed.
- Result: chain 082 > 083 > 084 > 085 > 086 (+076, user go-ahead); 087 (082,083,066,032) > 088 > 090 > 091 (+086).
- Next: designer runs 082; user approves before 083/087.

## 2026-11-29 01:42 — planner — 097–172 MCP server, flags, settings tabs, 11 features, statement import, categorise
- Did: wrote 76 task files 097–172; added 097–172 to 022 Depends on. Decisions: MCP auth = owner email one-time-code login, refresh token in gitignored mcp-server/session.json (chmod 600), RLS applies; Shortcut = separate hashed single-purpose token RPC (017), flag-checked in DB; migrations 012 flags, 013 checkin/worth_it, 014 letters, 015 tag_ranges, 016 statement source, 017 cash shortcut, 018 fee kind (conditional on 150/151). Overview cards via one insights registry (130), mount order 130>131>132>139>127>144>157.
- Result: plan ready; no code written.
- Next: start 097 (opus), 104 (designer), 105 (opus, after 083 file exists), 150 (sonnet, local only); open questions to user.

## 2026-11-29 01:48 — manager — planning answers
- Did: recorded 6 user answers (MCP code login, left-today from budgets, letter language, fees in spending + card, Shortcut rules + EGP 20k cap, statements ±3 days + batch undo) in tasks 097–170.
- Result: plan 052–172 ready; nothing built.
- Next: start 097 and 150.
