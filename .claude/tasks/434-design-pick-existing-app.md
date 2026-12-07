# 434 — Design: pick an existing app (or "+ New subscription") when linking

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** done (approved 2026-12-07)
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
Design the first step of the link dialog: a dropdown of the user's saved apps plus "+ New subscription", which reveals the existing add form. The owner approves before any build.

## Context (read only these)
- web/src/features/subscriptions/SubLinkDialog.tsx, FindApp.tsx
- web/src/components/Combobox.tsx (reuse; no new picker)
- docs/design/txn-create-subscription/, docs/design/find-app/, docs/design/sub-amount-suggest/

## Acceptance criteria
- [ ] `docs/design/pick-existing-app/` has DESIGN.md and a clickable prototype (EN + AR, light + dark, 375px + 1280px).
- [ ] Shows: the dropdown (app name, price/cycle, logo; searchable via the shared Combobox), the "+ New subscription" row, the form hidden until "+ New" is chosen, and the empty state (no saved apps: straight to the add form, no dropdown).
- [ ] States the rule per entry point: Review D, Review H "It's a new subscription", transaction detail "Create subscription". Also: does the picker show in edit mode (no: edit has a link) and on the detected-row link mode. Owner decided for Review D: picking an existing app links that merchant's unlinked automatic charges to it; manual links and the app's own merchant stay as they are.
- [ ] Says what the picker offers for H: the current app is excluded (the charges are "not this" app).
- [ ] Lists every new string (EN + AR) and every new Combobox option (if any).
- [ ] Owner approval recorded in Result.

## Out of scope
- Any code. Schema. Changing the add form fields.

## Result

Design delivered 2026-12-06: `docs/design/pick-existing-app/` (DESIGN.md, prototype.html/css/js; EN+AR, light+dark, 375+1280 via the prototype bar). One new Combobox option: `pinned` (the "+ New subscription" row, never filtered). Open questions are listed at the end of DESIGN.md. **Owner approval: approved 2026-12-07** (design + answers below).

## Owner answers (2026-12-07)
1. Transaction detail button: rename to "Link to a subscription" when saved apps exist; keep "Create subscription" when none.
2. Review H: hide only the suggested app.
3. Detected-row "Link to an app": no picker.
4. Transaction detail picker: list all saved apps.
Design approved by owner 2026-12-07. 435 may start.
