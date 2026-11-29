# 038 — Security and code review of the web app

- **Role:** reviewer
- **Complexity:** complex   → model: opus (auth, untrusted SMS rendering, owner writes)
- **Status:** done 2026-11-29 (0 critical, 1 major -> executor, task 080)
- **Depends on:** 024–037
- **Can run in parallel with:** 039
- **Supersedes:** 012-review-web-app

## Goal
Read-only review of everything under `web/` against `code-quality` and the security checklist.

## Context (read only these)
- `web/` (all files except `web/vendor/` and `web/fonts/`)
- Tasks 015, 016, 017 → grants and policies (what the app may write)
- `docs/design/dashboard/DESIGN.md` → Accessibility

## Acceptance criteria
- [ ] Findings in Result as critical / major / minor with file:line; critical ones are sent back to the owning task (024–036).
- [ ] Checked explicitly: no `innerHTML`/`insertAdjacentHTML`/`document.write` with data; no service-role key or token; CSP has no `unsafe-inline`/`unsafe-eval` and no third-party origin except the Supabase project; filter values never string-built into PostgREST expressions; every write uses only the columns granted in 003–006, and manual inserts pin `source/kind/currency/bank`; no delete call on categories, tags, settings or fx_rates; errors shown, not swallowed; no real data in the repo (scan of `git diff`).
- [ ] Ponytail check: no unused code or speculative options; shared helpers reused rather than copied.

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done. -->

### Review 2026-11-29 (reviewer, opus), branch web-wave-2

**Verdict: 0 critical, 1 major (send back to executor, owner task 080), many minors.**

Checks run:
- `node --check` on all 70 web JS/MJS files (excluding vendor and fonts): all pass.
- `node --test web/tests/`: 32/32 pass.
- `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`eval`: none in web/. The only `new Function` is in the dev check `web/data.check.mjs:5`, which reads the repo's own source and is not shipped data.
- Inline style: no `style=`. Colour and width go through `style.setProperty` (CSSOM, allowed under `style-src 'self'`).
- CSP `web/index.html:6`: no `unsafe-inline`/`unsafe-eval`. The only third-party origin is `https://samakrgrdarewmzlondm.supabase.co`.
- Secrets: `web/config.js` is tracked and holds the URL plus one `sb_publishable_` key. The scan found 0 `sb_secret_` and 0 JWTs. **This is acceptable**: the publishable key is public by design, and RLS `is_owner()` plus column grants protect the data.
- PostgREST filters: one string-built `.or()` at `web/screens/transactions.js:46`. Input is capped at 100 characters, double-quoted, and has `\ " % _ *` escaped (`transactions.js:41`). This is safe. Every other filter uses `.eq/.in/.contains` with bound values. (The MCP side `mcp-server/server.py:109` is guarded by `UNSAFE` in `_text`, `server.py:65-68`.)
- Writes compared with the grants in 003–018 (019 is not applied):
  - transactions insert/update: `manual-transaction.js:247-263` writes kind, account_id, currency, amount, description, merchant_id, category_override, note, occurred_at, fx_rate, fx_source. All are granted (004, 011).
  - Other transactions updates: `transaction-detail.js:148-158` (category_override, note, fx_rate, fx_source), `transaction-detail.js:180` and `checkin.js:76` (worth_it, 013). All granted.
  - Manual inserts pin `source:'manual'`, kind and currency. `bank` is not sent, but the 011 trigger sets it from the account (`011:80-82`), so this is correct.
  - Other tables, all inside their grants: categories (009), tags (009), tag_ranges (015), transaction_tags (005), checkins (013), settings features and default_currency (006, 012), fx_rates (006), merchants display_name, app_domain and category_id (003, 010), rules (003).
- Delete calls: only on transactions (manual-only policy), transaction_tags and tag_ranges. **None on categories, tags, settings or fx_rates.**
- Real-data scan of `git diff main...web-wave-2` (291 files; vendor, fonts and graphify-out excluded). Shapes only:
  - 0 JWT, 0 secret key, 0 phone, 0 IBAN, 0 bank-SMS shapes.
  - 32 long-digit runs: repeated-digit fixtures in `supabase/tests/live/*_check.sql`, plus SVG path data in `docs/design/dashboard/prototype.html`. None pass Luhn.
  - 5 masked-card shapes: all fake-looking digits, in `mac-sync/tests/test_parse_fees.py`, `mcp-server/server.py` and `mcp-server/tests/test_server.py`.
  - 2 emails: both example domains.
  - 19 "EGP n,nnn" amounts in design docs and task files. These look like made-up samples.
  - None of the private files (config.json, report.html, .sync_state.json, session.json, imports/) are in the diff.

#### Major
1. **One-component rule (CLAUDE.md first code rule), triage 080: still open.**
   - The dialog header and shell are built 7 times: `web/dialogs/manual-transaction.js:64`, `web/dialogs/transaction-detail.js:44`, `web/screens/settings-common.js:48`, `web/screens/subscriptions.js:110`, `web/screens/settings-rates.js:78`, `web/dialogs/confirm-delete.js:19`, `web/dialogs/icon-picker.js:118`.
   - The field helper is built 3 times: `settings-common.js:56`, `manual-transaction.js:71`, `subscriptions.js:83`.
   - The error banner is built twice (`manual-transaction.js:85`, `transaction-detail.js:40`) and inline about 8 more times (`subscriptions.js:104`, `settings-tags.js:127`, `settings-categories.js:180`, `letter.js:31`, `regret.js:23`, `cash-check.js:48`, `checkin-prompt.js:24`).
   - Fix: move `shell`/`field` from settings-common.js into `web/ui.js` as `dialogShell(dlg, title, ...body, { titleId })`, `field(id, label, control, { help, extra })` and `errorBanner(msg)`. Swap every caller. Delete the local copies.
   - **Owner: executor, task 080.**

#### Minor: triage of the build list
- Object.hasOwn (056): **fixed** (`web/icon-lib.js:16`, `web/icons.js:33`).
- Subscriptions (137):
  - Local chip(): **still open** (`web/screens/sub-watch.js:37`; inline chips at `subscriptions.js:142-146`). Fix: add an option to `ui.js chip`.
  - pct() returns Infinity when previous_price is 0: **still open** (`subscriptions.js:148`, `sub-watch-calc.js:7`). Fix: guard `previous_price > 0` in the `increases`/`rose` filters.
  - `.in()` URL length: **won't fix** (`subscriptions.js:175`). There are only tens of ids.
  - `stateError` ' ' hack: **still open** (`subscriptions.js:67`). Fix: let `stateError` omit the body when `body === null` (`ui.js:60`).
- Heatmap (133):
  - Bidi: **still open** (`heatmap.js:29,47,59`: the "EGP n" text is not isolated in RTL). Fix: use `bidi()` or `money()`.
  - Month taken from rows[0]: **still open** (`heatmap.js:24`). Fix: pass ctx.month.
  - Meter has no value: **still open** (`left-today.js:36` uses role=img with a static label). Fix: put the percent in aria-label.
  - mountInsights has no catch: **still open** (`overview.js:86` `.then` with no catch; `overview-insights.js:20` returns without `await`, so a rejected async render escapes the try and hides every card). Fix: `return await`, and add `.catch` at overview.js:86.
- Arabic sum_b plural for 11+: **still open** (`cash-check.js:24`; it needs a "{n} سحبًا" key, like `settings-tags.js:67`). `cash-check.js:59` uses `.replace` instead of the tr vars. The pointless aria-live is **still open** (`cash-check.js:57`).
- Check-ins (118):
  - upsert/insert path: **fixed / acceptable** (`checkin.js:168-171`; the comment explains there is no update grant on week_start).
  - tag_ranges `.single()`: **fixed** (`settings-tags.js:70-74` writes by id; no `.single()` on tag_ranges remains).
- Transactions Rating filter, drill-down, row chips, and changing the merchant's category from the detail dialog (126/128/129): **SCOPE GAP for the owner, not a bug.** None of these were built (`transactions.js:33` SHOWS has no rating; `transactions.js:90-116` row has no worth-it chip; `transaction-detail.js:76-83` only offers the override).
- Combobox redraw loses focus (128): **fixed**. `review.js:92,152,180,193` onPick stores state without redrawing, and `draw(keepFocus)` restores focus (`review.js:211`).
- Multi-range tag edit (148):
  - Shows the first range only: **still open** (`settings-tags.js:89`). The one-range UI rule is stated at `settings-tags.js:69`, but 015 and the MCP allow several ranges. Fix: show "N more ranges, edit in chat" when there are more.
  - Raw error.message shown: **still open** (`settings-tags.js:127`, `settings-categories.js:180`, `subscriptions.js:104`, `transaction-detail.js:61,160`).
- letter.js stale-response guard (145): **still open** (`letter.js:28-33`). Fix: a token counter, as in `transactions.js:166`.
- Unused `.fees .fees-type` (157): **still open** (`web/style.css:725`). Delete it.
- web/config.js tracked: **acceptable** (see the checks above).

#### Minor: new
- `settings-tags.js:123,128`: after an insert, `edit` is set to true, so the "tag added" toast can never show. Fix: keep a `wasNew` flag.
- `review.js:67` `done()` ignores the reload error. A failed reload shows a false "all done" empty state. Fix: check `.error` and call `stateError`.
- `settings-features.js:31-35`: features are saved by read-modify-write from the cached settings. Two quick toggles can lose one change. Fix: disable all switches while a save runs, or re-read first.
- `subscriptions.js:102`: the update has no `.select('id')`, so an RLS no-op looks like success.
- `transactions.js:76-77`: `.catch(() => {})` swallows dialog import errors, and the comment "032 provides the dialog" is stale. `transactions.js:158`: a failed "Load more" is silent.
- `letter.js:45`: a clipboard failure is silent.
- DRY: `fill()` exists twice (`cash-check.js:38`, `sub-watch.js:34`). Move one node-interpolating `t` into `web/i18n.js`.
- `index.html:6` hardening: add `base-uri 'none'; form-action 'self'`.
- `transaction-detail.js:140`: the selector has no `CSS.escape` (ids are UUIDs, so this is a nit; settings-categories.js:143 already escapes).

#### Non-web, for the owner
- 011:
  - fx_source relabel: **still open**. The owner can set fx_source freely on update (004:81).
  - Disabled categories are not blocked: **still open** (the 011:99-106 policy checks the type only).
- 016: a statement charge can take an income category: **still open** (the 016:134-138 policy has no category check).
- 017: invisible Unicode in the shortcut description: **still open**. `[[:cntrl:]]` at 017:91 misses format characters such as U+200B and U+202E.
- MCP:
  - No control-character check on description: **still open** (`mcp-server/server.py:26-32`, used at L235 and L453).
  - Tests live in two places: **still open** (`mcp-server/test_write_tools.py` and `mcp-server/tests/`).
  - Edit tools can't clear a note: **still open** (server.py:195,208,236 only set the note when it is non-empty).
- categorise SKILL step 4 should name merchant_id: **still open** (`.claude/skills/categorise/SKILL.md:12`).
- 018:
  - No test for a duplicate id within one call: **still open** (018:70 documents the limit; 018_check.sql only tests duplicates across calls).
  - tx_added counts fee fills: **won't fix**. This is documented at 018:55.
- 030 ranked() (from the earlier list): `chart-category-calc.js:10` drops categories with spend <= 0. Owner decision. Not graded.

Needs a human click-through (no browser here): the CSP in a real browser (DevTools console free of violations), dialog focus return, RTL heatmap text.


- [ ] 030: chart-category-calc ranked() drops categories with net spend <= 0, so bars can differ from the hero when refunds exceed charges. Decide: accept or note it on the card.

- [ ] One-component rule (CLAUDE.md, 2026-11-29): list any UI control built more than once in web/ (own select/dialog/chip/picker markup in a screen) and plan the swap to the shared component.
