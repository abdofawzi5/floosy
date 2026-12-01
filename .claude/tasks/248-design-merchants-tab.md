# 248 — Design: Merchants tab and merge flow

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** awaiting owner approval (design delivered 2026-12-01)
- **Depends on:** none
- **Can run in parallel with:** 245, 246, 247
- **Owner approval:** required before 249, 250 and 251 start.

## Goal
Design a new main nav tab **Merchants**, and a flow to merge 2+ merchants into one. Build a clickable prototype in `docs/design/merchants/`.

## Owner decisions (fixed, do not reopen)
- **Nav:** "Merchants" is a main tab next to Transactions and Subscriptions. EN/AR like every screen.
- **Row content:**
  - name (`display_name`, else the bank descriptor `id`);
  - logo (`logo_data`, loaded only on this screen);
  - category, changeable from the row;
  - transaction count;
  - total spent.
- **Search and sort:**
  - search by name or bank descriptor;
  - sort by spend, count, name or last seen.
- **Tap a merchant:** opens Transactions filtered to it. Transactions has no merchant filter today; 249 adds one.
- **Rename:** reuses `web/dialogs/merchant-edit.js`.
- **Merge is permanent:**
  - pick 2+ merchants, then choose the one to keep;
  - everything moves to the kept merchant; the others are deleted;
  - the confirm step must say it **cannot be undone**.
- **Merge known limit:** a later SMS with an old descriptor brings the old merchant back. The merge dialog needs one plain line about this. Propose the wording.

## Context (read only these)
- `docs/design/redesign/` (the base style), `docs/design/subs-review-missing/DESIGN.md` (latest dialog patterns), `.claude/skills/ui-ux-standards/`
- `web/ui.js` shared components:
  - `listRow`, `avatar`, `categoryChip`, `chipOf`;
  - `dialogShell`, `dialogFooter`, `field`, `notice`, `segmented`, `pageHeader`;
  - `stateLoading`, `stateEmpty`, `stateError`.
- `web/combobox.js` (category picker and merchant picker), `web/dialogs/confirm-delete.js`, `web/dialogs/merchant-edit.js`
- `web/screens/review.js` (how a category is changed from a row today), `web/screens/subscriptions.js` (row + pencil + icon button layout)
- `web/screens/transactions.js` (filters sheet, active-filter chips, month picker)
- `web/app.js` `NAV`/`TABS` (the mobile tab bar has 4 items today)
- Data: `v_merchants` columns per `.claude/tasks/245-merge-merchants-migration.md` → Spec

## Design questions to answer in DESIGN.md
1. **Nav fit:**
   - Where does "Merchants" go in `TABS` order?
   - How does the mobile tab bar fit 5 items? Or is Merchants desktop-nav-only plus a link? It must stay usable at 360px.
   - Which icon is used, from `web/icons.js`?
2. **Row:**
   - layout and the tap targets: row tap opens Transactions; there is a rename pencil and a category control. Each control is at least 44px, with its own aria-label.
   - "Total spent" = `spent_egp` (EGP equivalent; USD rows waiting for a rate are not counted). Say so in a hint, or not?
   - Show "last seen"?
   - Merchants with 0 transactions: shown, at the bottom.
3. **Category change from the row:**
   - an inline combobox, or a small dialog with the shared category combobox?
   - It writes `merchants.category_id`, as Review does.
4. **Search and sort:**
   - a search field plus a sort control (`segmented`, or the combobox?);
   - the default sort (proposal: spend, high first);
   - is the sort kept in the hash (`#merchants?sort=…&q=…`)?
5. **Merge selection.** Pick the option that adds **no new component** if it works. Proposal: a row action "Merge…" opens a dialog. In it:
   - the tapped merchant is the default "keep";
   - add more merchants with the shared merchant combobox; each shows as a removable `chipOf`;
   - a radio or segmented control picks the one to keep;
   - each merchant shows its count and total;
   - the dialog shows the sum after the merge.

   The alternative is a select mode with checkboxes. Only choose it if the dialog fails, and name the new component it needs.
6. **Confirm step:**
   - wording that names the kept merchant and how many are deleted;
   - "cannot be undone";
   - the ingest limit line;
   - subscription links that will be dropped, with how many (the collision rule in 245);
   - a danger button;
   - the error and success toasts.
7. **Transactions merchant filter (for 249):**
   - Proposal: the hash `#transactions?merchant=<id>`, shown as a removable active-filter chip with the merchant's name. It ignores the month, so all months show while it is set.
   - Decide how the month picker behaves while the filter is set.
8. **States:** loading, empty (no merchants), no search results, error with retry. EN/AR, RTL, light/dark.

## Acceptance criteria
- [ ] `docs/design/merchants/DESIGN.md`:
  - answers questions 1–8;
  - names every shared component used or changed (any change is a new option, never a fork);
  - lists open owner questions at the top.
- [ ] `docs/design/merchants/prototype.html` is clickable. It shows:
  - the Merchants list with search, sort, category change and rename;
  - the tap-through to filtered Transactions (a mock is fine);
  - the merge dialog and confirm step, with the error and success toasts;
  - every state, in EN/AR and light/dark.
- [ ] The prototype:
  - uses `web/tokens.css` and a CSP meta tag;
  - has no inline script or style and no network calls;
  - uses only made-up merchants, amounts and dates.
- [ ] Owner approval is recorded at the top of DESIGN.md and in this task's Result. Adjust 249–251 if the design changes their scope.
- [ ] Status and Result are updated. One WORKLOG entry is appended with `>>`.

## Out of scope
- Production code. SQL (245 owns it).

## Result
Delivered `docs/design/merchants/DESIGN.md` and `prototype.html` (+ `prototype.css`, `prototype.js`). Answers questions 1-8; names every shared component; 7 open owner questions at the top of DESIGN.md. Key proposals: Merchants is the 5th tab (last), store icon; row = body button + category combobox chip + rename + merge (44px each); sort by combobox, default Most spent, kept in hash; merge in a dialog with chipOf + shared comboboxes (no new component), confirm step with "cannot be undone", known-limit line and dropped-links count; Transactions filter hides the month picker and shows "All months".
**Owner approval: pending.** 249, 250 and 251 must not start until DESIGN.md has the `Approved:` line.
