# Review: group similar merchants (task 092)

Status: approved by delegation 2026-11-29 (owner waived review; open-question defaults stand). 093 and 094 must not start before it.
Style, palette, type, tokens: unchanged, see `docs/design/dashboard/DESIGN.md` (fixed brand, so `ui-ux-pro-max` was not needed). The prototype reuses `docs/design/dashboard/prototype.css` plus `groups.css`.
Open `prototype.html`. Top bar: language, theme, screen state (Loaded / Loading / Empty / Error), next save (works / fails / rule saved but assign fails), Reset. Made-up merchants only.

## Open questions (answer or accept the default)
1. **Rule default.** The shared word (e.g. `STREAMLY`) is broad on purpose. Accept the rule checkbox on by default (planner's proposal), or default it to off?
2. **A rule re-categorises other merchants.** Inserting a rule makes the database re-apply all rules to every non-manual merchant (`rules_changed`, migration 001). So a rule can also categorise merchants outside the group. Design: show them before saving ("Also matches 1 other merchant... They get the category too.") and do not block. OK?
3. **Generic first words.** A merchant whose first word is generic (city, `STORE`, `PAY`...) stays single. The list below is a starter; who extends it later?
4. **Order.** Groups first (largest total first), then single merchants in today's order. OK?
5. **Display names in Review.** 071 designs names only for Subscriptions. This design keeps the raw id on Review cards, as today. If the owner wants name plus mono raw id on Review cards too (the 071 row look), that is one more option on the card, not a change here.
6. `re:` rules are POSIX regex in Postgres; the browser check uses JS regex. Differences are rare for simple patterns; the database stays the authority. OK?

## Decision: client only, no migration
Groups are a view over `v_review` rows: the browser computes them. Assign = the existing `merchants` update with `.in('id', ids)` (already used by bulk). Rule = the existing `rules` insert (`priority 100`, `pattern`, `category_id`). No new table, view, column or grant, so no change to RLS, `ingest()` or the sync token. Nothing about groups is stored (they re-form on every load), so a wrong group costs nothing. Limit: rule insert and assign are two calls (as in Make a rule today), so a partial failure is possible and is designed below.

## Grouping rule
Key of a merchant id, in order:
1. Remove a processor prefix at the start: `PAYPAL *`, `SQ *`, `SP *`, `GOOGLE *` (case-insensitive, spaces around `*` allowed). Other prefixes stay part of the name.
2. Upper-case; turn digits, punctuation, symbols and `_` into spaces. Letters of any script count (Arabic works).
3. Use words of 3+ letters only. Skip `WWW HTTP HTTPS COM THE` and take the next word.
4. If that word is on the **generic list**, the merchant stays single: `SHOP STORE MARKET MALL PAY PAYMENT ONLINE BANK ATM POS EGYPT CAIRO GIZA` (starter list, one constant).
5. A group is 2+ merchants with the same key. A merchant is in one group at most. Everything else is a single card, as today.

The reference implementation is `keyOf` / `split` in `groups.js` (checked with node against the examples).

Made-up examples:

| Merchant ids | Result |
|---|---|
| `STREAMLY*MONTHLY 8814`, `STREAMLY.COM CAIRO 22`, `PAYPAL *STREAMLY` | group **Streamly** (prefix, digits, `.COM` and the city tail fall away) |
| `SQ *CORNER CAFE 112`, `CORNER CAFE NASR CITY`, `CORNER PHARMACY 07` | group **Corner**: a **false positive** (cafe and pharmacy). Handled by member cards and rule validation, see below |
| `صيدلية النور 3`, `صيدلية النور - المعادي` | group **صيدلية** (Arabic works; title shown as is) |
| `STREAMING HUB 9` | single (`STREAMING` is not `STREAMLY`); a rule `STREAM` would still match it, see rule block |
| `WWW.STREAMLY.COM` | key `STREAMLY` (WWW and COM skipped), joins group Streamly |
| `CAIRO MALL 3`, `AB 12`, `FUELPOINT 5521` | single (generic word; no 3-letter word; no partner) |
| `GOOGLE *CLOUDBOX`, `GOOGLE *MAPFLOW` | two different keys, not grouped |

The group is a suggestion. Escape hatch for a wrong member: assign it from its own card (it leaves the group), then the group assign covers the rest. No "remove from group" control (YAGNI).

## Group card (collapsed by default)
One `article.card` per group, placed before the singles. Parts, top to bottom:
1. **Header row:** group checkbox (44x44 target, tri-state), then the disclosure button filling the row: 40px round neutral `layers` icon (`.cico`), title, chevron. Title = the shared word in title case (`Streamly`; Arabic as is), 18px semibold, `dir="auto"`. Sub line: `4 merchants · 9 charges` and the total (mono, EGP like today's cards).
2. **Assign row:** the shared combobox (063, searchable) with placeholder "Choose…" and the button `Assign 4 merchants` (count in the label so the scope is clear; no confirm dialog and no undo, like today's assign).
3. **Rule block** (muted box, always visible, also when collapsed): checkbox `Also make a rule` (on by default), then the field `When the merchant contains` with the pattern input (default = the shared word upper-cased, `dir="ltr"`, `maxlength` 80, trimmed), help line, error slot, live status line.
4. **Members** (hidden until opened): the **existing Review card, unchanged** (checkbox, id, stats, Example message, combobox, Assign, Make a rule), indented with a 2px rail on the inline-start edge. The prototype omits "Make a rule" on member cards to stay small; the build keeps it.

Disclosure: button with `aria-expanded`, `aria-controls` the members region, label "Streamly, 4 merchants, 9 charges. Show merchants". Chevron right when closed, down when open, mirrored in RTL (same as 071). Open state is kept per group word while the screen is open and survives a redraw. Focus stays on the disclosure button.

## Rule block behaviour
- **On/off:** checkbox. Off dims the pattern field (value kept) and hides status lines. On by default for every group.
- **Editing:** plain text = case-insensitive "contains"; `re:` prefix = regex (same as the database).
- **Live status line** (`aria-live="polite"`, updates while typing): "Matches all 3 merchants here." (check icon) or "Matches 2 of 3 merchants here." (warning icon). A second line only when others match: "Also matches 1 other merchant not in this group: STREAMING HUB 9. They get the category too." (info icon, up to 3 ids, never blocks). Text plus icon, never colour alone.
- **Validation on Assign** (only when the box is on):
  - empty: "Enter some text to match."
  - bad regex: "That pattern is not valid."
  - **must match every member**: "Does not match: CORNER PHARMACY 07. Assign those first, or change the pattern." (up to 3 ids, then "and N more").
  The error is inline under the field (`role="alert"`, `aria-invalid`) and focus moves to the field. Nothing is saved. The owner can untick the rule to assign the group without one.
- **No category chosen:** the group combobox gets `aria-invalid` and focus (063 rule); the rule is untouched.
- **Save order:** insert the rule, then assign all members.
  - Rule insert fails: nothing assigned, toast "Couldn't save. Try again.".
  - Rule saved but assign fails: toast "Rule saved, but the merchants were not assigned. Press Assign again."; the card shows a "Rule saved" chip and the checkbox is off and disabled, so a retry does not insert a duplicate rule; help reads "The rule is saved. Assign again to finish the group.".
- **Success:** the group card, and any outside merchants the rule also categorised, leave the list. Toast "Rule saved. 3 merchants assigned to Subscriptions." plus, when outside merchants matched, "1 other merchants matched the rule too." (build: proper plural). Without a rule: "3 merchants assigned to Subscriptions.". If a member was changed elsewhere meanwhile, the reload shows fewer members.
- When a member leaves (assigned from its own card), the group count and total update; at 1 member left it becomes a normal single card.

## Select-all and bulk with groups
- Selection is always per merchant id; groups only add a shortcut.
- **Group checkbox** selects or clears all its members; indeterminate when some are selected. Expanded members show their own checkboxes in sync.
- **Select all** selects every merchant, grouped or single; its state follows the count.
- **Bulk bar** is unchanged and counts merchants ("5 selected"). It assigns the selected merchants regardless of grouping and never creates a rule. The group Assign button ignores the selection and always means the whole group.

## States
| State | Behaviour |
|---|---|
| Loading | three skeleton bars (`stateLoading`), unchanged |
| Empty | "All caught up" / "Every merchant has a category." (`stateEmpty`), unchanged; also after the last group is assigned |
| Load error | `notice err` "Could not load the merchants." + Try again (`stateError`) |
| No group exists | list looks exactly like today (all singles); no empty "Groups" heading |
| Saving | a second click is ignored while a save runs (existing `busy` guard) |
| Save error | toast "Couldn't save. Try again."; the card stays as it was; partial case above |

## Copy (EN / AR)
| EN | AR |
|---|---|
| 1 merchant / {n} merchants | تاجر واحد / تاجران / {n} تجار / {n} تاجرًا (use `Intl.PluralRules('ar')`) |
| {n} charges | {n} رسوم |
| Assign {n} merchants | تعيين {n} تجار / تعيين التاجرين / تعيين {n} تاجرًا |
| Show merchants / Hide merchants | عرض التجار / إخفاء التجار |
| Also make a rule | أنشئ قاعدة أيضًا |
| When the merchant contains | عندما يحتوي التاجر على |
| Future merchants matching this get the category automatically. | التجار المطابقون مستقبلًا يحصلون على التصنيف تلقائيًا. |
| Matches all {n} merchants here. | تطابق كل التجار هنا ({n}). |
| Matches {k} of {n} merchants here. | تطابق {k} من {n} تجار هنا. |
| Also matches {k} other merchants not in this group: {list}. They get the category too. | تطابق أيضًا {k} من التجار خارج هذه المجموعة: {list}. سيحصلون على التصنيف أيضًا. |
| Enter some text to match. | اكتب نصًا للمطابقة. |
| That pattern is not valid. | النمط غير صالح. |
| Does not match: {list}. Assign those first, or change the pattern. | لا تطابق: {list}. عيّنها أولًا أو غيّر النمط. |
| Rule saved | تم حفظ القاعدة |
| The rule is saved. Assign again to finish the group. | تم حفظ القاعدة. اضغط تعيين مرة أخرى لإكمال المجموعة. |
| Rule saved. {n} merchants assigned to {c}. | تم حفظ القاعدة. تم تعيين {n} إلى {c}. |
| {n} merchants assigned to {c}. | تم تعيين {n} إلى {c}. |
| Rule saved, but the merchants were not assigned. Press Assign again. | تم حفظ القاعدة لكن لم يُعيَّن التجار. اضغط تعيين مرة أخرى. |
| Couldn't save. Try again. | تعذّر الحفظ. حاول مرة أخرى. |

Existing Review strings (Select all, N selected, Assign to selected, Example message, last seen...) are unchanged. Full set in `groups.js` (`T`).

## RTL, themes, sizes
- RTL: logical properties only. Checkbox and icon on the right, chevron mirrored, member rail on the right edge. Merchant ids, patterns and id lists in messages are `dir="ltr"`; amounts `<bdi dir="ltr">`; group titles `dir="auto"`.
- Light and dark: tokens only (`--muted-bg`, `--warn`, `--ok`, `--tint`, `--color-*`); no new colours.
- 375px: one column; assign row stacks (combobox full width, button under it); combobox opens as the 063 bottom sheet; all targets >= 44px. 1280px: card keeps the content column; assign row is combobox + button on one line from 900px.
- Motion: chevron turn 150ms, off under `prefers-reduced-motion`. Focus ring is the global 3px primary outline.

## Shared components reused (no forks)
- **Combobox (063):** group assign and bulk bar, no change.
- **Review card** (existing `card()`): members and singles, unchanged.
- **Disclosure** (071 option 2: one helper in `web/ui.js`, button + `aria-expanded` + panel): the group header. If 071's helper is not built yet, 093 builds it there, not in `review.js`.
- Chip, `.btn`, `.field/.input/.help/.err`, toast, `stateLoading/Empty/Error`.

**Options to add (no new component):**
1. Disclosure helper: an option for a **leading checkbox beside the button** (never inside it; no nested interactive controls).
2. Grouping (`keyOf`, `split`) and the rule matcher go in a small pure module (e.g. `web/review-groups.js`) with a self-check from the examples above, not in the screen.
3. Rule block: the existing `rule()` in `review.js` is the single-merchant version. 093 turns it into one function with options `{ members, defaultPattern }` so single and group share the code; do not copy it.

## Not designed (flag)
- Un-grouping, renaming a group, remembering a user's own grouping.
- Reviewing or editing saved rules (Settings).

## Approval
Not yet approved. When the user approves, record here: date + what was approved (this DESIGN.md and `prototype.html`, with the answers to the open questions).
