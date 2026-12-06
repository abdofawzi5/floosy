# 434 — Design: pick an existing app (or "+ New subscription") when linking

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** todo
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
- [ ] States the rule per entry point: Review D, Review H "It's a new subscription", transaction detail "Create subscription". Also: does the picker show in edit mode (no: edit has a link) and on the detected-row link mode.
- [ ] Says what the picker offers for H: the current app is excluded (the charges are "not this" app).
- [ ] Lists every new string (EN + AR) and every new Combobox option (if any).
- [ ] Owner approval recorded in Result.

## Out of scope
- Any code. Schema. Changing the add form fields.

## Result
