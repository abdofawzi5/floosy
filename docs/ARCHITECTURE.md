# Architecture: Floosy

> Read this when designing, adding a module, or changing structure. Keep it current: whoever changes
> the structure updates this file in the same task.

## Overview
Floosy is a one-person personal finance tool. It turns the owner's CIB and HSBC (Egypt) bank SMS into a relational database:
- spending by category;
- every subscription with its next renewal;
- monthly totals.

A Mac script is the only writer. A future mobile app will read the views.

## Components and dependency direction
```
macOS Messages (chat.db, read-only)
        ↓
mac-sync (Python, stdlib)     parse → normalise merchant → build rows → detect subscriptions
        ↓  HTTPS: POST /rest/v1/rpc/ingest   (publishable key + secret token)
        ↓  also: pending_fx_dates / set_fx_rates (USD→EGP rates), merchant_logo_todo / set_merchant_logos and link_logo_todo / set_link_logos (logos)
Supabase Postgres (Frankfurt) tables → triggers categorise → views aggregate
        ↓  supabase-js with the owner's magic-link login + RLS policies
web/ (React + Vite app, built to dist/)     Mobile app (not built yet)
```

| Part | Folder | Depends on |
|---|---|---|
| Parsing (pure: SMS text → transaction dict) | `mac-sync/parse.py` | nothing |
| Normalising, categorising, subscription detection | `mac-sync/analyze.py` | `parse.py`, `categories.json` |
| Sync to the database | `mac-sync/sync.py` | `parse.py`, `analyze.py`, `config.json` |
| Local report (offline, no database) | `mac-sync/analyze.py` + `template.html` | the above |
| Database schema, rules and views | `supabase/migrations/` | nothing in this repo |
| Web dashboard (React + TypeScript + Vite; login, shell, router, EN/AR, light/dark) | `web/` | Supabase (publishable key + owner login), `assets/design-tokens.css` (copied to `web/tokens.css`) |
| MCP server (acts as the signed-in owner; `login.py` sign-in with the emailed 6-digit code or the copied sign-in link, `supa.py` REST client) | `mcp-server/` | Supabase (publishable key + owner session in `session.json`), `web/src/config.ts` or `mcp-server/config.json` |
| iPhone cash Shortcut (one cash expense by voice; its own token) | `docs/shortcut-cash.md` | RPC `add_cash_shortcut` (anon, publishable key + Shortcut token) |
| Claude skills (on request, never automatic) | `.claude/skills/{categorise,statement-import,monthly-letter}/SKILL.md` | the MCP server tools |
| Old Google Sheets version (not used) | `legacy/` | nothing |

## Main modules
| Module | Responsibility | Key files |
|---|---|---|
| parse | Regexes for CIB/HSBC English and Arabic SMS. Kinds: charge, refund, declined, atm, xfer_out, xfer_in, salary, card_payment | `mac-sync/parse.py` |
| analyze | `body()` decodes `attributedBody`; `norm()` merges merchant spellings; `detect_subscriptions()` finds monthly/yearly charges | `mac-sync/analyze.py` |
| sync | Sends only new messages (tracked by `.sync_state.json` `last_rowid`) in chunks of 1,500, then replaces the subscriptions table. Then two best-effort steps with time budgets: USD→EGP rates (keyless currency API, mirror as fallback; only date and currency leave the Mac) and logos for merchants and subscription links (only the owner-set app domain goes to the icon services, DuckDuckGo then Google; each kind is a separate best-effort step). Each sent transaction carries `fee_egp` when the SMS states a fee | `mac-sync/sync.py` |
| rules seed | Starter category rules (substring patterns) | `mac-sync/categories.json` |
| schema | Tables, triggers, views and RPCs. Migrations 001–037 are applied (019 `rules_update`, 020 `sms_edits_hidden`, 021 `subscription_links`, 022 `link_logos`, 023 `unusual_spend_flag`, 024 `merge_merchants`, 025 `review_recent_only`, 026 `cash_account`, 027 `account_tags` on 2026-12-01; 028 `subscription_link_tx`, 029 `merge_keeps_sub_links` and 030 `v_transactions_sub_category` on 2026-12-02; 031 `merchant_aliases` on 2026-12-04) | `supabase/migrations/` |
| MCP tools | Read: transactions, search, month totals, review inbox, categories, tags, rules, accounts, rates, flags. Write (owner is asked first): merchant category, rules, manual transactions, tags and tag ranges, rate, flags, worth-it, letters, statement match/import/undo, subscription links (list, set, delete; live, 021 applied) | `mcp-server/server.py`, `statement_match.py` |
| web insights | Feature-flagged cards (check-in, worth-it, sub watch, cash check, fees, letter, USD view, trip tags); the flags are read in `web/src/` (settings store); the owner's merchant name or the id is shown | `web/src/features/*` |

## Data model
Tables:
- `categories`;
- `rules` (`priority`, `pattern`; a `re:` prefix makes it a regex);
- `accounts` (`BANK:last4`);
- `merchants`, keyed by the SMS terminal descriptor, e.g. `FAWRYPF YUGI 3`;
- `raw_sms` (all messages; OTPs masked);
- `transactions` (one per parsed SMS, same id as its `raw_sms` row; `reviewed` locks a row, 034);
- `subscriptions` (rebuilt each sync).

Added by migrations 004–037 (the header of each file has the detail):
- **004** `transactions`: `source` (`sms`, `manual`, `statement`), `description`, kind `cash_expense` (hand-added cash, counts as spending); USD columns `fx_rate`, `fx_source` and generated `amount_egp` (a foreign row with no rate is pending and in no total); generated `sms_id` (the id only for SMS rows, FK to `raw_sms`). An ATM withdrawal is no longer spending (`cash_withdrawn_egp`).
- **005** `categories` look fields (EN/AR name, icon, colour, budget, disabled; `name` stays the English name); `tags`; `transaction_tags` (hand-added); `category_tags` (a category's tag with `since`/`until`, `until` exclusive). `v_transactions` gains tag arrays (`tag_ids`, `inherited_tag_ids`).
- **006** `settings` (one row; `default_currency`); `fx_rates` (EGP per 1 unit, per currency and month; `api` or `manual`, manual wins); view `v_month_rates` (rate per month, estimate flag).
- **007/008** RPCs `pending_fx_dates(token)` and `set_fx_rates(p)`; the token check fails closed.
- **009** `color_hex` on categories and tags (preset `color` stays as fallback); `categories.icon` takes any Lucide name (format check).
- **010** `merchants`: owner-set `display_name`, `app_domain`; `logo_data` and `logo_checked_at` written only by the sync via `merchant_logo_todo` / `set_merchant_logos`.
- **011** hand-added rows of any kind except declined, optional merchant; `transactions_guard` trigger. `v_review` counts SMS rows only. Auto-rating skips manual non-USD rows.
- **012** `settings.features` jsonb of boolean flags (missing = off; fixed key list).
- **013** `transactions.worth_it`; `checkins` (weekly, Saturday to Friday); view `v_monthly_regret`.
- **014** `monthly_letters` (one per month and language, plain text, written through the MCP server).
- **015** `tag_ranges` (Cairo dates, both ends inclusive); `v_transactions` also tags rows dated in a range (counted as inherited).
- **016** `source = 'statement'` with `statement_ref` (unique) and `statement_batch`; `delete_statement_batch(batch)` undoes an import.
- **017** RPC `add_cash_shortcut(p)`: one cash expense from the iPhone Shortcut. See `docs/shortcut-cash.md`.
- **018** `transactions.fee_egp` (SMS charges only; informational, already inside the amount); `v_monthly_totals` gains `fees_egp`, `fee_count`; `ingest()` stores the fee and fills a missing one on re-ingest.
- **020** SMS rows: kind, account, rate and description editable; the bank's first value of each is kept in `transactions.bank_values` (written only by `transactions_guard`). `transactions.hidden` (SMS rows only) drops a row from every view. `v_transactions` gains `edited`, `bank_values`.
- **021** (applied) `subscription_links`: the owner's name, plan, price, cycle, next renewal, app domain and note for a subscription. Kept apart from `subscriptions` because the sync rebuilds that table. A link matches a detected subscription on `merchant_id` + `currency` + `amount` (unique when `merchant_id` is set; App Store charges share one merchant and are split by amount). `merchant_id` null = an App Store subscription with no SMS yet. A price change stops the match until the link amount is updated.
- **022** (applied 2026-12-01) `subscription_links`: `logo_data`, `logo_checked_at` (same checks as 010; no icon column), written only by the sync via `link_logo_todo` / `set_link_logos` (same fail-closed token check). A new `app_domain` clears the logo.
- **024** (applied 2026-12-01) `v_merchants` (one row per merchant, including those with no visible transaction: `tx_count`, `spent_egp`, `last_seen`; `security_invoker`) and `merge_merchants(keep, merge)`: a permanent merge that moves transactions, subscriptions and subscription links onto `keep`, then deletes the merged merchants, in one transaction. `transactions_guard` allows a `merchant_id` change only while the merge runs.
- **026** (applied 2026-12-01) Cash is a real account: `accounts` row `cash` (bank `cash`, type `cash`). Every manual `cash_expense` row carries `account_id = 'cash'`; `transactions_guard` fills it when a client sends no account. Check `transactions_cash_manual_only`: SMS and statement rows never use the cash account.
- **027** (applied 2026-12-01) `account_tags(account_id, tag_id)`: a tag on an account shows on every old and new transaction of that account, computed in `v_transactions` (inherited, like category and range tags). `v_accounts` (one row per account, including those with no visible transaction: `tag_ids`, `tx_count`, `spent_egp`, `last_seen`; `security_invoker`). `accounts.label` is the owner's rename (check `accounts_label`: null or 1–60 characters, not blank, no control characters).
- **028** (applied 2026-12-02) A transaction stores its subscription: `transactions.subscription_link_id` (FK `subscription_links`, indexed, null = none) and `subscription_link_source` (`auto`, `manual` from the web, `claude` from the MCP server). `subscription_links.category_id` is the subscription's category. `sub_link_rule(merchant_id, kind)` is the only home of the auto rule: a charge, refund or declined row links to its merchant's link when the merchant has exactly one link; amount and currency are never matched. Triggers: `transactions_sub_link` (insert, update; runs after `transactions_guard`) and `subscription_links_relink` (insert, merchant change, delete). The rule only ever writes `auto` rows; `app.sub_relinking` is the transaction-local flag for bulk relinks. Backfill linked 38 existing rows, all `auto`.
- **029** (applied 2026-12-02) `merge_merchants` repoints `manual` and `claude` links from a deleted duplicate link to the kept one, source kept (028's before-delete trigger would otherwise reset them to `auto`).
- **030** (applied 2026-12-02) `v_transactions` gains `subscription_link_id` and `subscription_link_source` (appended) and a linked row counts under its subscription's category.
- **031** (applied 2026-12-04) `merchant_aliases(id, merchant_id)`: `id` is a merged-away merchant id, `merchant_id` the kept merchant. `merge_merchants` writes one alias per merged id, repoints aliases that pointed at a merged id to `keep` (chains stay flat) and deletes an alias whose id is `keep` first. `ingest()` maps transaction and subscription merchant ids through the aliases, so a merged merchant is never re-created. Subscriptions that collide on (merchant, currency, amount) after mapping keep one row: the newest `last_charge`, then the lowest id. Merges made before 031 have no alias.
- **032** (applied 2026-12-06) an outgoing transfer (`xfer_out`) is spending when the owner set `category_override` to anything but `transfer_out`, or hand-added a tag (`transaction_tags`; since 037 any effective tag counts, inherited included). `v_transactions` gains `is_spend` (appended; true for charge, refund, cash_expense and spending transfers), the only place the rule lives. `v_spending` lets those rows in; `v_monthly_totals` gains `transfers_spent_egp` (appended) and `transfers_out_egp` keeps only non-spending transfers.
- **034** (applied 2026-12-07) `transactions.reviewed` (default false; backfill marked every row dated before 2026-12-07 Cairo). Trigger `transactions_z_reviewed_lock` (runs after `transactions_guard` and `transactions_sub_link`): on a reviewed row only `reviewed` may change, and unmarking must be the only change in its statement; a reviewed row cannot be deleted, so `delete_statement_batch` fails as a whole. `transaction_tags` insert and delete raise on a reviewed row. Allowed inside security-definer functions only: `merge_merchants` moves the row, deleting a subscription link clears it, `set_fx_rates` fills a missing rate. `ingest()` re-ingest and the after-insert/update relink skip reviewed rows. Error: P0001, `transaction is reviewed: mark it not reviewed first`, hint `transaction_reviewed`. `v_transactions` gains `reviewed` (appended).
- **035** (applied 2026-12-07) a hidden transaction is never reviewed: unmarks hidden reviewed rows and adds check `transactions_hidden_not_reviewed` (`not (hidden and reviewed)`), so a hidden row cannot get stuck behind the 034 lock.
- **037** (applied 2026-12-21) `transaction_tag_exclusions(transaction_id, tag_id)`: the owner removes one inherited tag (category, date range or account) from one transaction. `v_transactions` drops excluded tags from `tag_ids` and `inherited_tag_ids`, gains `excluded_tag_ids` (appended; inherited tags removed right now), and `is_spend` now reads the effective tags (inherited included). Grants: select, insert (transaction_id, tag_id) and delete to `authenticated`, nothing for anon; RLS owner-only. A reviewed transaction is locked like `transaction_tags`: trigger `transaction_tag_exclusions_reviewed_lock` reuses 034's function (P0001, hint `transaction_reviewed`). Known limit: Undo of a deleted manual row restores its hand tags, not its exclusions.

**A category lives on the merchant, not the transaction.** A transaction's category is worked out in this order:
1. `category_override` on the transaction;
2. the transaction kind (ATM → cash, transfers, salary, card repayments). A hand-added cash expense uses its own category, and ATM is no longer spending;
3. the category of the subscription the transaction is linked to (030; a link with no category falls through);
4. the merchant's category;
5. `uncategorised`.

So categorising a merchant once re-labels its whole history and all future transactions.

Triggers:
- `merchants_categorise`: when a merchant is inserted, it gets a category from the rules. When someone edits a category by hand, it is marked `category_source = 'manual'`.
- `transactions_sub_link` and `subscription_links_relink` (028): keep `subscription_link_id` right. See migration 028.
- `rules_changed`: re-runs the rules on every non-manual merchant. It sets the session flag `app.reapplying` so these updates aren't mistaken for manual edits.

Views for readers (`security_invoker`):
- `v_transactions`;
- `v_spending` (expense and installment categories, plus spending transfers: rows with `is_spend` and a non-zero `spend_amount`; web filters read `is_spend`, never the kind list);
- `v_monthly_summary` (month × category);
- `v_monthly_totals`;
- `v_review` (uncategorised merchants seen in SMS, biggest spend first);
- `v_month_rates`, `v_monthly_regret`.

Months are in Africa/Cairo time.

## Security
- RLS is on for every table, with **no policies**. Nothing is readable or writable with the public key.
- The Mac sync can only call `ingest(p)` and `merchant_categories(token)`. Both are `security definer`, executable by `anon` only, and check the token in `private.config` (a schema the API can't reach).
- `merchant_aliases` (031) has RLS on, no policies and all privileges revoked from `public`, `anon` and `authenticated`. Only the security-definer `merge_merchants` writes it and only `ingest()` reads it.
- Helpers (`reapply_rules`, `rule_category`) aren't executable over the API.
- The FX rate fetch asks the public rate CDN for one URL per date, so the CDN sees, with the Mac's IP, which days had foreign-currency activity. Only the date and currency are sent.
- The MCP server (`mcp-server/`) signs in as the owner with an emailed 6-digit code and calls the REST API with the publishable key plus the owner's access token, so RLS applies exactly as in the web app. A signed-in user who is not the owner sees nothing; the client does not work around that. It never uses the service-role key or the sync token. The refresh token lives in `mcp-server/session.json` (gitignored, chmod 600, written atomically, re-saved after every rotation). Tokens are never printed or logged.
- Owner write rights (via RLS and column grants, 003 onward): category, note, rate and `worth_it` on any row; insert, update and delete of manual rows only; `fx_rate` on USD rows; categories and tags can be added and edited but never deleted; untagging is allowed; `tag_ranges` can be deleted; `account_tags` select, insert (enabled tag only) and delete (027, applied); `transaction_tag_exclusions` select, insert and delete (037; locked on a reviewed row); `accounts.label` update, the rename (027; id, bank and type stay read-only); `settings`, `features`, `monthly_letters` and `subscription_links` (021, applied; every column but `id` and `updated_at`) are owner-only. `merge_merchants` (024, applied) is owner-only (`is_owner()` is its first statement) and permanent: it deletes the merged merchants. SMS rows also: kind, account, description and `hidden` (020; amount, date, currency and merchant stay frozen). Statement rows are read-only apart from the first list; `fee_egp` has no grant for anyone. Statement rows are removed only as a whole batch through `delete_statement_batch` (owner-only, never anon). `reviewed` (034): the owner may mark and unmark any row; anon has no privilege on it. A reviewed row is read-only for the owner too (trigger, not grants) until unmarked.
- `transactions_guard` (trigger) enforces what column grants cannot, since grants are table-wide: frozen columns on non-manual rows, `bank_values` kept from the bank's first values on SMS edits (a client value is ignored), bank derived from the account, no future dates, no `api` rate on manual inserts.
- Subscription links on transactions (028, applied): the owner may update `subscription_link_id` and `subscription_link_source` on any row, and set `subscription_links.category_id`. D11 (claude never overwrites a `manual` link) is **not a security boundary**: the web and the MCP server both sign in as the owner, so it only holds while each client sends its own source.
- `add_cash_shortcut` has its own token, stored only as a SHA-256 hash in `private.config`; the sync token cannot call it and it cannot call `ingest()`. It is off unless the `cash_shortcut` flag is on, checks the token first, and has no rate limit (see `docs/shortcut-cash.md`). The token hash is not stored yet (owner step).
- The logo step sends only the owner-set app domain (merchant or subscription link) to the icon services (DuckDuckGo, then Google). Logos are stored as small `data:` images (no SVG). The sync token's logo RPCs reach only the logo columns and the domain.
- Find app (Brandfetch): the browser sends only the typed name (digit-tokens stripped) to `api.brandfetch.io`, on button press, together with the owner's IP. The Brandfetch client ID is public by design (`web/src/config.ts`); the CSP `connect-src` allows that one host. Only `name` and a validated `domain` are used from the answer.
- CSP: `web/middleware.ts` (Vercel Routing Middleware, no Next.js) answers `/`. It fetches `index.html`, writes a fresh 128-bit nonce (`crypto.getRandomValues`, base64) into `<meta name="csp-nonce">`, and sends `Content-Security-Policy` with `style-src 'self' 'nonce-…'` (no `'unsafe-inline'`, scripts `'self'` only) and `Cache-Control: no-store`. The policy is built in `web/src/services/csp.ts`; `web/src/services/styleCache.ts` gives the nonce to the one Emotion cache (key `mui`, `@layer mui`), so every MUI `<style>` tag carries it. No nonce means strict CSP without one (fails closed). Assets get their headers from `vercel.json`; `/index.html` redirects to `/` unless the request has the `x-floosy-raw` header (the middleware's own sub-request, which would otherwise loop).
- When the mobile app is built, add Supabase Auth and read-only `select` policies for the owner. Don't open the tables to `anon`.

## Conventions
- Python: standard library only, run with `python3 -I`. Functions stay small; parsing stays pure (no I/O).
- Merchant ids are upper-case and normalised by `norm()`. ATM locations are prefixed `ATM · `.
- Errors: the sync stops with `SystemExit` and Supabase's message. Re-running is safe, because every insert is `on conflict do nothing`.
- Config & secrets: `mac-sync/config.json` (gitignored, chmod 600). Never put them in code or git.
- Web (`web/`): React + TypeScript (strict) + Vite, built to `web/dist/`. `src/` has `pages/` (routes), `components/` (one shared component per control), `features/<name>/` (screens' parts and hooks), `services/` (all logic and Supabase calls), `stores/` (Zustand UI state), `types/`, `i18n/` (EN/AR strings), `theme/` (MUI from `tokens.css`). Server data goes through TanStack Query, one key per card; an update invalidates only the keys it changed. **Rendering rule:** data from the bank, the DB or the user is shown as React text, never `dangerouslySetInnerHTML`. No inline scripts or style attributes outside MUI's nonce'd styles.
- Tests: `mac-sync/tests/`, `mcp-server/tests/` (Python `unittest`) and `web/` (Vitest + Testing Library in `src/`, Playwright in `e2e/`; `npm --prefix web run test|e2e`), all with made-up samples only.

## Decisions (newest first)
- 2026-12-07: A reviewed transaction is locked in the database (034), not only in the web: one trigger compares the whole row (`to_jsonb`, minus generated columns) so new columns are covered without editing it. Merchant-level operations (merge, link delete) and the sync's missing-rate fill still reach reviewed rows; they are told apart by `current_user` (a security-definer function's owner, never `anon`/`authenticated`), not by a client-settable flag.
- 2026-12-06: "Not a subscription" is a merchant flag (`merchants.not_subscription`, 033), not a deleted row: the sync rebuilds `subscriptions` every run, so the web hides flagged merchants in `fetchSubscriptions` (one filter, `shownSubscriptions`). `subscription_links` are never hidden, and the action is not offered on linked rows. `ingest()` is unchanged.
- 2026-12-06: CSP `style-src 'self' 'nonce-…'`, nonce per request from `web/middleware.ts` on `/` (MUI/Emotion injects styles at runtime, so a static `style-src 'self'` cannot work; no `'unsafe-inline'`).
- 2026-12-06: The web dashboard moves from plain no-build ES modules to React + TypeScript (strict) + Vite, MUI (Material 3, themed from `tokens.css`) + Tailwind CSS, TanStack Query (server state, one key per data card, updates invalidate only affected keys) + Zustand (UI state), Vitest + Testing Library + Playwright. Migrated in place in `web/` (tasks 338-419); the old plain-JS dashboard is deleted. Supersedes the 2026-11-28 no-build decision; rules in `code-quality` §5 and §8.
- 2026-12-21: Any effective tag, inherited included (category, date range, account), makes an outgoing transfer spending; the owner opts out per transaction by removing the inherited tag (`transaction_tag_exclusions`). Supersedes the 2026-12-06 rule that only hand-added tags counted.
- 2026-12-06: An outgoing transfer counts as spending when the owner categorised it (not `transfer_out`) or hand-tagged it; `v_transactions.is_spend` is the one place the rule lives.
- 2026-12-02: Finding an app's domain calls Brandfetch Brand Search from the browser on button press (public client ID, empty hides the button). This partly supersedes the 2026-11-29 line that the CSP never calls out; logos are still fetched only by the Mac sync.
- 2026-12-02: A linked transaction counts under its subscription's category in every view; a per-transaction override still wins.
- 2026-12-02: A transaction stores its subscription (auto by rule, manual, claude); the rule never overwrites manual or claude rows; amount is never matched.
- 2026-12-01: Cash is a real account (`cash`); manual cash rows carry it, the guard fills it when a client sends none.
- 2026-12-01: Account tags are view-computed, like category and date-range tags.
- 2026-12-01: A merchant merge is a permanent rewrite, not an alias: `merge_merchants` moves the rows onto the kept merchant and deletes the merged ones (no alias table to keep in sync). Two limits of the ingest and sync paths: a later SMS with an old bank name re-creates that merchant (`ingest()` inserts it from the descriptor), and the sync re-creates a merged-away merchant that still has a subscription, empty.
- 2026-12-01: Logo fetch tries DuckDuckGo, then Google's favicon service, because DuckDuckGo often returns an empty or oversize icon. `LOGO_MAX` stays at 20 KB: the database checks (010/022) cap `logo_data` at 28,000 chars, so a bigger logo would be skipped.
- 2026-12-01: Subscription links get their own logo (022), fetched by the Mac sync from the link's `app_domain` like merchant logos, because App Store links share one merchant. New token RPCs instead of widening the merchant ones; no icon column.
- 2026-11-30: SMS rows are edited in place; the bank's first value of each edited field (kind, account, rate, description) is kept in `bank_values` for "Bank said" and reset. SMS rows are hidden, never deleted, so a resync cannot bring them back. Merchant rename = `merchants.display_name`; the bank descriptor (`merchants.id`) stays the key for rules and resync.
- 2026-11-29: Statement import and the categorise skill run only on request through the MCP tools, never automatically. Skills: `.claude/skills/statement-import`, `categorise`, `monthly-letter`.
- 2026-11-29: Fees are not a new kind. `fee_egp` is stored on the SMS charge and reported apart (`fees_egp`, `fee_count`) without being added to spending again.
- 2026-11-29: The iPhone cash Shortcut gets its own single-purpose token (hash only in the database), a cap of EGP 20,000 per call and a feature flag, instead of the sync token or an owner session.
- 2026-11-29: Bank-statement rows are a third `source` (`statement`) with a unique `statement_ref` for idempotent re-import; undo is per batch only.
- 2026-11-29: Insights are feature flags in `settings.features` (missing = off), shared by web and the future app, instead of a table per flag.
- 2026-11-29: Date-range tags (`tag_ranges`, inclusive ends) are resolved in `v_transactions`; nothing is copied onto transactions.
- 2026-11-29: Hand-added rows of any kind (not declined) live in `transactions` with a generated `sms_id` FK to `raw_sms`; `v_review` counts SMS rows only.
- 2026-11-29: Merchant logos are fetched by the Mac sync from the owner-set domain only and stored as data URIs, so the CSP and the database never call out.
- 2026-11-29: Category colours are an optional `color_hex` beside the required preset; icons are free Lucide names (vendored library in `web/vendor/lucide/`).
- 2026-11-28: `amount_egp` is a generated column (rate × amount for foreign rows, null while pending).
- 2026-11-28: FX rates are fetched by the Mac sync from the keyless currency API (mirror as fallback) and written through token-gated RPCs (`pending_fx_dates`, `set_fx_rates`); only the date leaves the Mac.
- 2026-11-28: `categories.name` stays the English name (ingest's seed path and `v_spending` use it); Arabic is a separate column.
- 2026-11-28: Category-tag changes go through the `set_category_tag` RPC (security invoker, so RLS applies).
- 2026-11-29: The Floosy MCP server is registered in `.mcp.json` as `floosy` (stdio: `python3 -I mcp-server/server.py`). One-time login: `python3 -I mcp-server/login.py` (emailed 6-digit code or the copied, unclicked sign-in link). The session lives in `mcp-server/session.json` (gitignored, never print it). Write tools (`set_merchant_category`, `add_rule`, `edit_rule`, manual transactions, tags, `set_rate`) are described to Claude as "ask the user before calling". `edit_rule` fails live until then: the `rules` table has no UPDATE grant (only insert on priority, pattern, category_id, note). `edit_rule` needs migration 019 (UPDATE grant plus owner_update policy); applying 019 is an owner step.
- 2026-11-29: The MCP server authenticates as the owner (option i): `login.py` asks Supabase for an email one-time code (`/auth/v1/otp`, `create_user: false`) and verifies the 6-digit code (`/auth/v1/verify`, `type: email`) or the copied sign-in link (`token_hash`, `type: magiclink`). No password, no redirect followed, no browser session tokens. The session (refresh token, access token, expiry) is kept in `mcp-server/session.json` with mode 600 and refreshed on expiry or a 401. RLS stays the only gate; no service-role key, the sync token is not used or widened. The default template has no code and can't be edited without custom SMTP (task 175), so the link path is the usual one: `login.py` checks host/path/type/token and POSTs only the token hash.
- 2026-11-28 (superseded by 2026-12-06): The dashboard is a static, no-build web app in `web/` (native ES modules, supabase-js vendored and pinned, Plex fonts vendored, strict CSP). Sign-in is a Supabase magic link using the PKCE flow, so the emailed link returns `?code=` and never collides with the `#hash` router. `config.js` holds only the project URL and publishable key.
- 2026-11-28: Supabase in eu-central-1 (Frankfurt). It is the closest region to Egypt, and the free tier includes Postgres, auth and an API for the future app.
- 2026-11-28: The sync writes through a token-checked `security definer` RPC rather than the service-role key, so the Mac never holds an admin key.
- 2026-11-28: Categories are stored on the merchant, with an optional per-transaction override. One manual fix then covers all past and future charges from that terminal.
- 2026-11-28: Pre-aggregated monthly views, so the app never reads every transaction.
- 2026-11-27: Dropped the Google Sheets version (`legacy/`) for a real relational database.
