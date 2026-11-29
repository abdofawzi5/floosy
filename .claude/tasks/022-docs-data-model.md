# 022 — Docs: data model, security and design status after 004–008

- **Role:** executor
- **Complexity:** simple   → model: haiku (docs only)
- **Status:** done
- **Depends on:** 021, 047 (both edit `docs/design/dashboard/DESIGN.md`), 052, 053, 054, 055, 056, 057, 058, 059, 060, 061, 062 (custom colours and icon library; docs must cover migration 009, the colour picker, the vendored Lucide library under web/vendor/lucide and the icon picker), 063, 064, 065, 066, 067, 068, 069, 070 (searchable dropdown; docs must cover web/combobox.js), 071, 072, 073, 074, 075, 076, 077, 078, 079, 080, 081 (subscription names and logos; docs must cover migration 010, merchant_logo_todo / set_merchant_logos, the sync logo step and what it sends, merchantName()), 082, 083, 084, 085, 086, 087, 088, 090, 091 (manual transactions of any kind; docs must cover migration 011, its policies, trigger, optional merchant, v_review counting SMS rows only, the FX RPCs auto-rating manual rows only in USD, and the manual-transaction dialog with tags; 089 dropped 2026-11-29), 092, 093, 094, 095, 096 (Review merchant groups, client-only; docs must mention web/screens/review-groups.js), 097–103 (MCP server: owner one-time-code login, session file, tool list, .mcp.json), 104–113 (Settings tabs, web/tabs.js, migration 012 features and isOn()), 114–119 (migrations 013–015: worth_it, checkins, v_monthly_regret, monthly_letters, tag_ranges in v_transactions), 120–125, 126–149 (check-in, worth-it, Overview insights registry, sub watch, cash check, letter, date-range tags), 150–159 (fees parser and migration 018 if not dropped), 160–170 (migration 016 statement source, migration 017 add_cash_shortcut and its token, statement import, Shortcut doc), 171–172 (categorise skill)
- **Can run in parallel with:** anything except 024 (both edit `docs/ARCHITECTURE.md`)

## Goal
Bring `docs/ARCHITECTURE.md` in line with migrations 004–006, and fix the stale approval line in the dashboard design doc.

## Context (read only these)
- `docs/ARCHITECTURE.md` → Data model, Security, Decisions
- Tasks 015, 016, 017, 043, 044, 045 → Design sections
- `docs/design/dashboard/DESIGN.md` lines 1–5 only

## Acceptance criteria
- [ ] Data model lists: manual cash rows in `transactions` (`source`, `description`, `kind = cash_expense`), USD columns (`fx_rate`, `fx_source`, generated `amount_egp`), category look fields, `tags`, `transaction_tags`, `category_tags` (since/until), `settings`, `fx_rates`, `v_month_rates`, and the tag arrays on `v_transactions`. The "category order" list says cash expenses use their own category and ATM is no longer spending.
- [ ] Components: the Mac sync also fetches USD→EGP rates (dependency arrow to the API).
- [ ] Security lists the owner write rights added (manual rows only; fx on USD rows; categories/tags without delete; untagging allowed) and the `transactions_guard` trigger.
- [ ] One Decision line per choice: manual rows in `transactions` with a generated `sms_id` FK; generated `amount_egp`; rates fetched by the Mac sync from the keyless currency API with its mirror as fallback, written through token-gated RPCs (only the date leaves the Mac); `categories.name` kept as the English name; `set_category_tag` RPC (security invoker).
- [ ] `DESIGN.md` lines 3 and 5 say "Approved by the user 2026-11-28" instead of PENDING. Nothing else in `docs/design/` changes.
- [ ] Only these two files changed.

## Out of scope
- The `web/` section (024 adds it).

## Result
Changed only `docs/ARCHITECTURE.md`: components (FX/logo RPC arrow, Shortcut, skills, MCP tools, web insights), Data model (004–018 by migration, category order), Security (owner write rights, transactions_guard, shortcut token, logo step), Tests line, 13 Decision lines. DESIGN.md lines 3/5 were already approved (2026-11-28), no change needed. Decision dates checked against `git log --diff-filter=A` of each migration: all match (004-007 on 2026-11-28, 009-018 on 2026-11-29), none estimated. Checked names against migration files by grep. Docs state 019 is not applied and the Shortcut token hash is not stored (owner steps).
