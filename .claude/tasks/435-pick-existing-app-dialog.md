# 435 — Link dialog: existing-app picker (shared Combobox)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** todo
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
