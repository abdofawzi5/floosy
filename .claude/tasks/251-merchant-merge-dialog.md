# 251 — Build: merge merchants dialog

- **Role:** executor
- **Complexity:** normal   → model: sonnet (the client calls an owner RPC; the RPC itself is 245's)
- **Status:** done (not tested in a browser)
- **Depends on:** 250, 247
- **Can run in parallel with:** 249

## Goal
Build the approved merge flow:
1. choose 2+ merchants;
2. choose the one to keep;
3. confirm, with "cannot be undone".

The flow calls `merge_merchants` **once**, with no client-side multi-step writes.

## Context (read only these)
- `docs/design/merchants/DESIGN.md` questions 5–6 + prototype
- `.claude/tasks/245-merge-merchants-migration.md` → Spec: the RPC arguments, the return shape, the link collision rule
- `web/ui.js` (`dialogShell`, `dialogFooter`, `chipOf`, `notice`, `errorBanner`, `toast`, `openDialog`, `dataChanged`), `web/combobox.js`, `web/dialogs/confirm-delete.js`
- `web/screens/merchants.js` (the entry point added here)

## Files
- new `web/dialogs/merchant-merge.js`. It is the one merge dialog. It holds no screen logic; the caller passes the merchants list and callbacks.
- `web/screens/merchants.js`: the entry point only.

## Acceptance criteria
- [ ] The flow cannot be confirmed with fewer than 2 merchants or with no kept merchant.
- [ ] The confirm step shows, in EN and AR:
  - the kept merchant's name;
  - how many merchants are deleted;
  - "cannot be undone";
  - the approved line about old descriptors coming back with new SMS.
- [ ] Confirm makes exactly one `db.rpc('merge_merchants', { keep, merge })` call, and the button is disabled while it runs. On error:
  - the dialog stays open;
  - the error banner says nothing changed;
  - the button is enabled again.
- [ ] On success:
  - a toast summarises the returned counts;
  - `dataChanged()` runs;
  - the list reloads, without the deleted merchants.
- [ ] Only shared components are used. Any missing ability is added as an option to the shared component.
- [ ] Tests pass: `node --test web/tests/`. `graphify update .` is run.

## Out of scope
- Undo. Any SQL. Changing `ingest()`.

## Result
- Files: new `web/dialogs/merchant-merge.js`; `web/screens/merchants.js` (merge row action, `onMerge` with the one `db.rpc('merge_merchants', { keep, merge })` and the pre-merge `subscription_links` read); `web/screens/merchants-calc.js` (`droppedLinks`) + test; `web/icons.js` and `web/index.html` (`merge` icon); `web/style.css` (`.mm-*` summary rows).
- Flow: choose (chips, add combobox, keep combobox, summary, limit notice, Review disabled via aria-disabled under 2) then confirm (red notice "cannot be undone", moved/deleted/dropped/limit lines, Back focused, one RPC, busy state, error banner keeps dialog open and refocuses the button). Success: close, toast with `moved_tx`, `dataChanged()` (app.js re-routes, so the list reloads from the hash).
- Combobox `chip` trigger option NOT added: the dialog does not need it; 250's `.mrow-acts` styling left as is.
- Checked: `node --test web/tests/` 231 pass; `node --check` on both files; `graphify update .`.
- Not checked: no browser run (focus, RTL, mobile sheet, real RPC). Dropped-links count comes from a client read of subscription_links; 'moved_tx' toast falls back to the loaded count. Focus-to-heading after success not done (falls to #main).

- Review 253 fixes: names isolated with U+2068/U+2069 in the confirm text and toast; after a successful merge focus moves to the new page heading (tabindex -1) once the list re-renders.
