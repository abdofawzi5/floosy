---
name: categorise
description: Categorise merchants on request, using the Floosy MCP tools. Use when the user says "categorise my merchants", "sort my inbox", "what needs a category", "add a rule for X", or the Arabic "صنّف التجار". The sync never categorises by itself.
---

Categorising is not automatic. The user asks, you propose, the user approves, then you write.

## Steps
1. Call `review_inbox`. It lists merchants that still need a category, with a redacted example SMS. If it is empty, say so and stop.
2. Call `list_categories` and `list_rules`. Use only category ids that exist. Never invent one.
3. For each merchant, propose a category. Where one pattern covers several merchants, propose a rule instead. The pattern is a plain substring, or `re:` plus a regex.
4. Check each rule before proposing it, and compare with `list_rules`. List the merchants it would hit. Drop or narrow any pattern that hits merchants that belong elsewhere.
   - Plain substring: call `search_transactions` with the pattern text (it is the same case-insensitive substring match the database uses).
   - `re:` regex: `search_transactions` cannot test it (it matches text literally). Call `list_transactions` (raise the limit, or filter by date) to collect the distinct merchant names. Then test the regex yourself, case-insensitive, on each name, the way Postgres `~*` does (unanchored search, not a full match). Keep the regex simple (classes, `|`, `^`, `$`, `.*`) so Python and Postgres agree. Put the matched merchants in "Also hits", and show a few that were not matched. If the list may be cut off by the limit, say the check is partial.
5. Show one table and nothing else is written yet:

| # | Merchant | Action | Category | Rule pattern | Also hits |
|---|---|---|---|---|---|
| 1 | Cafe Nile | set category | eating-out | | |
| 2 | Mart A, Mart B | add rule | groceries | `mart` | Mart A, Mart B |

6. Ask: "Apply these? Say yes for all, or the row numbers." Wait for a clear yes in this session.
7. Write only the approved rows. A partial yes writes only the named rows. Silence, "maybe" or a question is not a yes.
   - Single merchant: `set_merchant_category` (`merchant_id`, `category_id`).
   - Pattern: `add_rule` (`pattern`, `category_id`, optional `priority`, `note`).
   - Change an existing rule: `edit_rule` (`id` plus the fields to change). Ask first, like any write.
8. Report what changed: one line per row written, and the rows skipped.

## Rules
- No write without the user's explicit yes. Propose first, every time, even for one row.
- Never touch rows the user did not approve. If the user changes a row, show the table again.
- Use display names and category names with the user. Never quote SMS text or card numbers back.
- Do not guess when the example SMS is unclear. Put the merchant in the table as "unsure" and ask.

## If a write fails
- `edit_rule` needs migration 019, which the owner applies. On a permission error, offer `add_rule` with the corrected pattern instead, or tell the user 019 is still pending. Do not retry in a loop.
- Another error: show the message, write nothing more, and ask what to do.
