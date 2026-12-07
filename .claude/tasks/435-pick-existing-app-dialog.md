# 435 — Link dialog: existing-app picker (shared Combobox)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done
- **Depends on:** 434 (owner-approved)
- **Can run in parallel with:** none (436 reuses its props)

## Goal
Add the approved picker to `SubLinkDialog` add mode. Choosing an app calls `onSaved(link.id, link.name)` with no write of its own, so each caller's existing "after save" handler does the right write. Choosing "+ New" shows the current add form.

## Context (read only these)
- docs/design/pick-existing-app/ (approved)
- web/src/features/subscriptions/SubLinkDialog.tsx (`links` query already loaded), useSubLinkForm.ts
- web/src/components/Combobox.tsx
- web/src/i18n/subscriptions.ts

## Acceptance criteria
- [ ] Picker shows only when adding (no `link`) and a caller handles it (`onSaved` set, or the D mode from 436) and there are saved links; otherwise the dialog is unchanged.
- [ ] Uses the shared `Combobox`; any missing option is added to `Combobox` as a prop, not copied. No hard-coded text; EN + AR keys in `i18n/subscriptions.ts` (`SubKey`).
- [ ] Option `excludeLinkId` (or similar) hides one link (used by Review H).
- [ ] Picking an app does not create or edit a link. "+ New" shows today's form and save is unchanged.
- [ ] No new queries: reads `queryKeys.subscriptions.links()`.
- [ ] Pass: `npm --prefix web run typecheck`, `lint`, `test`, `build`.

## Out of scope
- Entry-point wiring (436). Schema.

## Result
Files: `web/src/components/Combobox.tsx` (+ `pinned` on `ComboOption`: drawn last, divider, primary colour, never filtered, not counted for `searchMin`), `web/src/features/subscriptions/SubLinkDialog.tsx` (props `excludeLinkId?`, `pickText?: PickText`; picker when `!link && !detected && onSaved` and 1+ app after exclusion; picking an app calls `onSaved(id, name)`, no write; "+ New" shows the unchanged form and focuses Name; no apps = empty note + straight to the form), `web/src/i18n/subscriptions.ts` (`lk_app, lk_app_ph, lk_app_h, lk_new_row, lk_excl, lk_empty, lk_form_open, lk_use_app, lk_cons_txn`, EN + AR), tests in `Combobox.test.tsx`, `SubLinkDialog.test.tsx`.
`PickText = { title?, primary?(app), notice?(app), warn? }`; defaults are the transaction-detail wording ("Use {app}", consequence "lk_cons_txn", info notice). 436 passes D/H wording (plural counts) and `warn: true`, `title` for H.
Checks: typecheck, lint, test (1522 pass), build all green.
Gaps: "+ New" row is last but not sticky-positioned while scrolling; "No app matches" text does not show because the pinned row keeps the list non-empty; detected-row mode never shows the picker; the transaction-detail toast and button rename belong to 436.
