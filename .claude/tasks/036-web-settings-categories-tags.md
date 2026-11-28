# 036 — Web: Settings categories and tags (add, edit, disable, category tags)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (unverified in a browser)
- **Depends on:** 035, 047 (budget field design approved by the user)
- **Can run in parallel with:** 029, 030, 032, 034

## Goal
Manage categories and tags as designed: add, edit, enable or disable, with no delete, set a monthly budget, and tag a category with the past/future question.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Settings (014) items 3–4 and the 047 budget field and the dialogs, Palette, Icons, Categories and tags in the product ("Tagging a category and the question")
- `docs/design/dashboard/prototype.html` (Settings catalog markup, category and tag dialogs, the inline question panel)
- Task 016 → Design (columns, policies, `set_category_tag`)
- `web/data.js`, `web/ui.js`, `web/icons.js`, `web/api.js`

## Behaviour
- Categories card: `userCategories()` (no "Uncategorised"), disabled ones at the bottom; row = icon in its colour, name in the current language with the other language muted below, its tags ("from 15 Nov" when `since` is set), Enabled/Disabled switch with text, Edit. "Add category" in the header.
- Category dialog: live preview, English and Arabic names (both required, max 40, inline errors), icon (16 native radios), colour (10 native radios with a check mark and "Also used by X"), Tags on this category. Budget field as designed in 047 (EGP, optional, > 0, blank = no budget). Insert `(name, name_ar, icon, color, monthly_budget_egp)`; update the same plus `disabled`.
- Tag chip in Edit category: replaces the chips with the inline question "Past and future" / "Only future" / Cancel, each with its hint and the count of existing transactions in that category; the answer calls `rpc('set_category_tag', {p_category, p_tag, p_add, p_past})` and toasts. A new category applies its chosen tags after insert with `p_past = false` (no question; it has no past).
- Tags card: tile in its colour, both names, "On N transactions · M categories" (counts from `transaction_tags` and `category_tags`), switch, Edit; "No tags yet" with Add. Tag dialog: preview, two names, colour.
- `name_ar` can be null (049): categories seeded by ingest() have none. Wherever an AR name is shown, fall back to `name`. The DB rejects a blank AR name but accepts null, so the dialog still requires both names when saving.
- Switch acts at once with the toast ("Gifts disabled. Hidden from pickers; old transactions keep it."). Every write calls `dataChanged()`.

## Acceptance criteria
- [ ] Setting, changing and clearing a budget shows on Overview ("of EGP N", "Over budget by", "No budget set"); 0, a negative value or text is blocked inline.
- [ ] No delete control for categories or tags anywhere in `web/`.
- [ ] A disabled category or tag disappears from every picker (cash dialog, detail, Review) but stays on its old rows and in the charts with "Disabled".
- [ ] Each of the four past/future answers produces the 016 `category_tags` rows and the right tags on old and new rows in Transactions.
- [ ] EN/AR, light/dark, 375 (bottom sheets) and 1280; pickers and switches work with the keyboard; targets >= 44px.
- [ ] Only `web/screens/settings-catalog.js` changed.

## Out of scope
- Bulk tagging. Deleting anything.

## Result
- Changed: `web/screens/settings-catalog.js` only (no CSS added; existing .srow, .opt, .cprev, .tgb, .ask classes were enough).
- Built: Categories card (enabled first, disabled last, switch with toast, Edit, budget line, active tags with "from <date>"), Tags card (counts from transaction_tags and active category_tags, empty state), category dialog (preview, EN/AR names max 40, 16 icon radios, 10 colour radios with "Also used by", budget field per 047, tag chips with the past/future question calling `set_category_tag`; new category applies tags after insert with p_past=false), tag dialog. All writes use `.select('id')` and toast DB errors; each success calls `dataChanged()`. No delete control. AR name falls back to `name`.
- Checked: `node --check`; grep shows no innerHTML, no inline style=, no delete calls. Not run in a browser.
- Notes: hand-tag count is capped by the PostgREST default of 1000 rows. Budget line text uses `monthly_budget_egp` (the real column name; DESIGN.md says `budget`).
