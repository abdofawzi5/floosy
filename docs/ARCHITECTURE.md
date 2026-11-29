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
Supabase Postgres (Frankfurt) tables → triggers categorise → views aggregate
        ↓  supabase-js with the owner's magic-link login + RLS policies
web/ (static HTML + ES modules, no build)     Mobile app (not built yet)
```

| Part | Folder | Depends on |
|---|---|---|
| Parsing (pure: SMS text → transaction dict) | `mac-sync/parse.py` | nothing |
| Normalising, categorising, subscription detection | `mac-sync/analyze.py` | `parse.py`, `categories.json` |
| Sync to the database | `mac-sync/sync.py` | `parse.py`, `analyze.py`, `config.json` |
| Local report (offline, no database) | `mac-sync/analyze.py` + `template.html` | the above |
| Database schema, rules and views | `supabase/migrations/` | nothing in this repo |
| Web dashboard (static, no build; login, shell, router, EN/AR, light/dark) | `web/` | Supabase (publishable key + owner login), `assets/design-tokens.css` (copied to `web/tokens.css`) |
| MCP server (acts as the signed-in owner; `login.py` one-time-code sign-in, `supa.py` REST client) | `mcp-server/` | Supabase (publishable key + owner session in `session.json`), `web/config.js` or `mcp-server/config.json` |
| Old Google Sheets version (not used) | `legacy/` | nothing |

## Main modules
| Module | Responsibility | Key files |
|---|---|---|
| parse | Regexes for CIB/HSBC English and Arabic SMS. Kinds: charge, refund, declined, atm, xfer_out, xfer_in, salary, card_payment | `mac-sync/parse.py` |
| analyze | `body()` decodes `attributedBody`; `norm()` merges merchant spellings; `detect_subscriptions()` finds monthly/yearly charges | `mac-sync/analyze.py` |
| sync | Sends only new messages (tracked by `.sync_state.json` `last_rowid`) in chunks of 1,500, then replaces the subscriptions table | `mac-sync/sync.py` |
| rules seed | Starter category rules (substring patterns) | `mac-sync/categories.json` |
| schema | Tables, the categorisation trigger, views, and the `ingest()` / `merchant_categories()` RPCs | `supabase/migrations/001_schema.sql`, `002_*.sql` |

## Data model
Tables:
- `categories`;
- `rules` (`priority`, `pattern`; a `re:` prefix makes it a regex);
- `accounts` (`BANK:last4`);
- `merchants`, keyed by the SMS terminal descriptor, e.g. `FAWRYPF YUGI 3`;
- `raw_sms` (all messages; OTPs masked);
- `transactions` (one per parsed SMS, same id as its `raw_sms` row);
- `subscriptions` (rebuilt each sync).

**A category lives on the merchant, not the transaction.** A transaction's category is worked out in this order:
1. `category_override` on the transaction;
2. the transaction kind (ATM → cash, transfers, salary, card repayments);
3. the merchant's category;
4. `uncategorised`.

So categorising a merchant once re-labels its whole history and all future transactions.

Triggers:
- `merchants_categorise`: when a merchant is inserted, it gets a category from the rules. When someone edits a category by hand, it is marked `category_source = 'manual'`.
- `rules_changed`: re-runs the rules on every non-manual merchant. It sets the session flag `app.reapplying` so these updates aren't mistaken for manual edits.

Views for readers (`security_invoker`):
- `v_transactions`;
- `v_spending` (expense, cash and installment only);
- `v_monthly_summary` (month × category);
- `v_monthly_totals`;
- `v_review` (uncategorised merchants, biggest spend first).

Months are in Africa/Cairo time.

## Security
- RLS is on for every table, with **no policies**. Nothing is readable or writable with the public key.
- The Mac sync can only call `ingest(p)` and `merchant_categories(token)`. Both are `security definer`, executable by `anon` only, and check the token in `private.config` (a schema the API can't reach).
- Helpers (`reapply_rules`, `rule_category`) aren't executable over the API.
- The FX rate fetch asks the public rate CDN for one URL per date, so the CDN sees, with the Mac's IP, which days had foreign-currency activity. Only the date and currency are sent.
- The MCP server (`mcp-server/`) signs in as the owner with an emailed 6-digit code and calls the REST API with the publishable key plus the owner's access token, so RLS applies exactly as in the web app. A signed-in user who is not the owner sees nothing; the client does not work around that. It never uses the service-role key or the sync token. The refresh token lives in `mcp-server/session.json` (gitignored, chmod 600, written atomically, re-saved after every rotation). Tokens are never printed or logged.
- When the mobile app is built, add Supabase Auth and read-only `select` policies for the owner. Don't open the tables to `anon`.

## Conventions
- Python: standard library only, run with `python3 -I`. Functions stay small; parsing stays pure (no I/O).
- Merchant ids are upper-case and normalised by `norm()`. ATM locations are prefixed `ATM · `.
- Errors: the sync stops with `SystemExit` and Supabase's message. Re-running is safe, because every insert is `on conflict do nothing`.
- Config & secrets: `mac-sync/config.json` (gitignored, chmod 600). Never put them in code or git.
- Web (`web/`): plain ES modules, no npm. Each screen is `web/screens/<name>.js` exporting `render(container, params)` with its own `{en, ar}` string table. **Rendering rule:** data from the bank, the DB or the user goes into the DOM only through `textContent`, `value` or DOM nodes (`h()` in `web/dom.js`), never `innerHTML`. The CSP is `style-src 'self'` with no inline scripts or style attributes: set dynamic styles through `el.style.setProperty(...)`.
- Tests: none yet. Put them in `mac-sync/tests/`, using made-up SMS samples only.

## Decisions (newest first)
- 2026-11-29: The Floosy MCP server is registered in `.mcp.json` as `floosy` (stdio: `python3 -I mcp-server/server.py`). One-time login: `python3 -I mcp-server/login.py` (emailed 6-digit code). The session lives in `mcp-server/session.json` (gitignored, never print it). Write tools (`set_merchant_category`, `add_rule`, `edit_rule`, manual transactions, tags, `set_rate`) are described to Claude as "ask the user before calling". `edit_rule` fails live until then: the `rules` table has no UPDATE grant (only insert on priority, pattern, category_id, note). `edit_rule` needs migration 019 (UPDATE grant plus owner_update policy); applying 019 is an owner step.
- 2026-11-29: The MCP server authenticates as the owner (option i): `login.py` asks Supabase for an email one-time code (`/auth/v1/otp`, `create_user: false`) and verifies it (`/auth/v1/verify`, `type: email`). No password, no magic-link redirect, no pasting browser tokens. The session (refresh token, access token, expiry) is kept in `mcp-server/session.json` with mode 600 and refreshed on expiry or a 401. RLS stays the only gate; no service-role key, the sync token is not used or widened. Needs `{{ .Token }}` in the Supabase magic-link email template (one manual dashboard step).
- 2026-11-28: The dashboard is a static, no-build web app in `web/` (native ES modules, supabase-js vendored and pinned, Plex fonts vendored, strict CSP). Sign-in is a Supabase magic link using the PKCE flow, so the emailed link returns `?code=` and never collides with the `#hash` router. `config.js` holds only the project URL and publishable key.
- 2026-11-28: Supabase in eu-central-1 (Frankfurt). It is the closest region to Egypt, and the free tier includes Postgres, auth and an API for the future app.
- 2026-11-28: The sync writes through a token-checked `security definer` RPC rather than the service-role key, so the Mac never holds an admin key.
- 2026-11-28: Categories are stored on the merchant, with an optional per-transaction override. One manual fix then covers all past and future charges from that terminal.
- 2026-11-28: Pre-aggregated monthly views, so the app never reads every transaction.
- 2026-11-27: Dropped the Google Sheets version (`legacy/`) for a real relational database.
