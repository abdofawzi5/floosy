# Floosy roadmap

Personal app, one owner, not for market. Every feature below has its task files in `.claude/tasks/`
(the numbers in brackets). Decisions taken with the owner on 2026-11-29 are written into each task
under "Decided with the user".

## Built (web dashboard, branch `web-wave-2`)
Login, Overview (totals, charts), Transactions, Review, Subscriptions, Settings (view, currency,
USD rates, categories, tags), cash-expense dialog. Tasks 024–036.

## Next
| Feature | Tasks | Notes |
|---|---|---|
| Transaction detail (category, note, set rate, several tags) | 032 | Hand rates for the pre-2024-03-02 USD rows |
| Custom colours (presets + spectrum picker + hex) | 052–059 | Migration 009 (`color_hex`) |
| Icon library (Lucide, vendored) + searchable icon picker | 052, 053, 060–062, 058 | Migration 009 opens `categories.icon` to a name pattern |
| One searchable dropdown for every picker | 063–070 | Shared `web/combobox.js` |
| Subscription names, app logos, charges grouped under each | 071–081 | Migration 010; logos fetched by the Mac sync, stored as `data:` images |
| Add any transaction by hand (one dialog; merchant and tags optional, category required) | 082–091 | Migration 011; only USD hand rows get online rates; no duplicate warning (089 dropped) |
| Review groups similar merchants | 092–096 | Client only |
| Local Floosy MCP server (owner login, named tools, no raw SQL) | 097–103 | Login by emailed 6-digit code |
| Feature flags + Settings sub-tabs | 104–113 | Migration 012 (`settings.features`), all flags start off |
| Weekly check-in + "Worth it?" + regret spending | 114, 120, 126–129 | Migration 013 |
| Overview cards: left to spend today, USD/inflation view, calendar heatmap | 121, 130–134 | Client only |
| Subscription watch (price rises, new/returned charges, cancel candidates) | 122, 135–138 | Client only |
| Cash check (ATM minus logged cash) | 123, 139–141 | Client only |
| Monthly letter written by Claude through the MCP server | 115, 124, 142–146 | Migration 014 |
| Date-range tags (trips) | 116, 125, 147–149 | Migration 015 |
| Bank and FX fees | 150–159 | Migration 018 only if needed |
| Bank statement import by Claude (local `imports/`, batch undo) | 160, 162–168 | Migration 016 |
| iPhone Shortcut for cash ("cash 50 taxi") | 161–164, 169–170 | Migration 017, own hashed token |
| Claude categorising skill (on request, via MCP) | 171–172 | |
| Docs, tests, review, deploy, verify | 022, 037–040 | 022 runs last |

## Rules for running the plan
- Workflow, model routing and code rules: `CLAUDE.md`. One component per UI element.
- Migrations apply in order 009 → 018, each only after its tests and review pass.
- Steps only the owner can do are parked, not faked: typing a login code, Supabase dashboard
  changes, creating real secrets (Shortcut token), browser testing, deploying to a public host.
