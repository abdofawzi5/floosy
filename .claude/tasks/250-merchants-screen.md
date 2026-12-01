# 250 — Build: Merchants tab (list, search, sort, category, rename)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 248 (owner approval), 247 (`v_merchants` live)
- **Can run in parallel with:** 249

## Goal
Build the Merchants tab exactly as approved in `docs/design/merchants/`, using only the shared components. The merge entry point is built in 251. This task leaves no merge button and no placeholder for it.

## Context (read only these)
- `docs/design/merchants/DESIGN.md` + prototype
- `web/app.js` `NAV`/`TABS`/`SCREENS`, `web/icons.js`
- `web/ui.js`:
  - `listRow`, `avatar`, `categoryChip`, `pageHeader`;
  - `stateLoading`, `stateEmpty`, `stateError`;
  - `dataChanged`, `toast`.
- `web/combobox.js`
- `web/dialogs/merchant-edit.js`
- `web/screens/review.js`, around line 136 (how the category is written to `merchants`)
- `web/screens/subscriptions.js` (row + pencil pattern), `web/data.js` (`load`, `category`, `name`, `merchantName`)

## Files
- new `web/screens/merchants.js`
- new `web/screens/merchants-calc.js`: pure search, sort and filter, with no DOM, like the other `*-calc.js` files
- `web/app.js`: the `NAV`, `TABS` and `SCREENS` entries
- `web/style.css`, only if the design needs it

## Acceptance criteria
- [ ] "Merchants" appears in the main nav where DESIGN.md puts it, with the approved icon and EN/AR label, and the page title is set.
- [ ] One `v_merchants` query loads the list, including `logo_data`. `data.js`'s cache stays without `logo_data`.
- [ ] Each row shows these, built with existing components:
  - the name (`display_name`, else `id`);
  - the logo via `avatar`;
  - the category;
  - the count;
  - the total, via `moneyNode`.
- [ ] Search matches the name or the bank descriptor, with `normalize` from `combobox.js` so Arabic works. Sort supports spend, count, name and last seen, and follows the approved default and hash behaviour.
- [ ] Changing a category from a row:
  - writes `merchants.category_id`;
  - calls `dataChanged()`;
  - on failure, shows the error and leaves the row unchanged.
- [ ] Rename opens `merchant-edit.js` unchanged. If the dialog lacks an option, add the option to the dialog; never fork it.
- [ ] Tapping a row goes to `#transactions?merchant=<encoded id>`.
- [ ] Loading, empty, no-results and error-with-retry states work. EN/AR and RTL are correct. Every control has an aria-label and a target of at least 44px.
- [ ] No screen-local copy of any shared control.
- [ ] Rows stay readable at every width from 320px to desktop, including about 600px (sidebar layout in a narrow window): the name column keeps a min width and the actions wrap below it instead of crushing the name to one letter per line. The approved prototype breaks at about 600px; do not copy that.
- [ ] Tests pass: `node --test web/tests/`. `graphify update .` is run.

## Out of scope
- Merge (251). The Transactions filter (249). Any SQL.

## Result
Built the Merchants tab. Files: new `web/screens/merchants.js`, `web/screens/merchants-calc.js`, `web/tests/merchants-calc.test.mjs`; edited `web/app.js` (NAV/TABS/SCREENS, EN/AR label), `web/style.css` (5 tab columns, 11px tab labels, `.mrow` rows), `web/tests/screens-smoke.test.mjs` (`v_merchants` fixture).
- One `v_merchants` `select('*')` (with logo_data); `data.js` cache untouched. Row = `listRow` + `avatar` + `moneyNode`; category = shared `combobox` (first option "No category" = `uncategorised`, since `merchants.category_id` is not null); rename = `merchant-edit.js` unchanged; row body goes to `#transactions?merchant=<encoded id>`. Search uses `normalize`; sort spend/count/name/seen, default spend; `sort` and `q` in the hash via `replaceState`. Rows with 0 transactions: dimmed, last, by name, "No transactions yet" and "—". No merge button (251).
- Width fix: `.mrow` is flex-wrap; the body has `flex:1 1 16rem` and `min-width:min(16rem,100%)`, so the category and pencil wrap under it instead of crushing the name.
- Checked: `node --test web/tests/` 230 pass, 0 fail (smoke renders the screen; calc test covers sort, search, empty-last). `graphify update .` run.
- Not checked: no browser run, so widths 320/600/desktop, RTL and the 44px targets are by CSS only. Failure path of the category write (revert) not exercised in a test.
- Note for 251: the row has no `combobox` `chip` option; I styled the existing trigger by CSS (`.mrow-acts`) instead of adding one.

- Review 253 fixes: category pick no longer calls dataChanged (sets m.category_id, invalidate() the data.js cache only); added the `chip` option to the shared combobox, merchants.js uses it, screen-only .mrow-acts .cb CSS replaced by .cb-chip; comment on the logo_data query.
