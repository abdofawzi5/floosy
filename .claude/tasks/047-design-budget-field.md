# 047 — Design: budget field in the category dialog, rate-source labels

- **Role:** designer
- **Complexity:** simple   → model: haiku (one field and copy changes inside an approved design)
- **Status:** approved by user 2026-11-28
- **Depends on:** none (013/014 approved)
- **Can run in parallel with:** anything that does not touch `docs/design/dashboard/` (all tasks except 022, which edits `DESIGN.md` lines 3 and 5; run 022 after this one)

## Goal
Add an optional monthly budget (EGP) to the Settings category dialog, and change the rate-source wording to match the new rate source. The user approves before 036 builds it.

## Decided with the user (2026-11-28)
- Budgets are editable in Settings, per category, in EGP. Overview already shows "of EGP N", "Over budget by" and "No budget set".
- USD rates now come from an online API (source `api`) or are entered by hand (`manual`). There is no SMS or CBE source any more.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Settings (014), USD rules, Overview (budget rules)
- `docs/design/dashboard/prototype.html` (category dialog, rate chips, rates table) and `prototype.css`
- `docs/design/dashboard/README.md` → open questions 1, 9, 12

## Deliverables
- Category dialog: an optional "Monthly budget (EGP)" field: label, help text "Leave empty for no budget", inline error for 0, negative or non-numeric values, and the live preview showing the budget. EN and AR copy. The category row in Settings shows the budget, or "No budget".
- Rate source labels everywhere (row chip, detail table, Settings rates table): "Online rate" / "By hand" (AR copy too), replacing SMS / CBE.
- `DESIGN.md`: update the Settings, USD rules and "Data changes needed" text to match (`fx_source` `api|manual`; budget column now owner-editable). `README.md`: mark questions 1–4, 8, 9, 11–13 and 16 answered, with the 2026-11-28 answers.

## Acceptance criteria
- [ ] The budget field works in the prototype in EN/AR, light/dark, 375 and 1280, with the keyboard, with a 44px target and AA contrast.
- [ ] No "SMS" or "CBE" rate-source label is left in the prototype.
- [ ] Made-up data only; no production code or migration changed.
- [ ] User approval recorded in Result (date and "approved"). 036 stays blocked until then.

## Out of scope
- Budgets in other currencies, budget history.

## Result
Designer, 2026-11-28. Not approved. 036 stays blocked until the user approves.

**Changed (docs/design/dashboard only):**
- `prototype.html`: category dialog has "Monthly budget (EGP)" (help "Leave empty for no budget.", inline error for 0, negative, non-numeric; saves to the category; live preview "Budget EGP 5,000.00 a month" / "No budget"). Settings category row shows the budget or "No budget". Rate labels are "Online rate" / "By hand" (EN and AR) in the chip, detail table and rates table. Sample rates use `api` (were `sms`/`cbe`). Made-up data only.
- `prototype.css`: one rule so the preview budget line wraps under the name.
- `DESIGN.md`: task 047 approval line; USD rules, Settings (rates source, budget dialog and row), accessibility note, and data items 5, 7, 11, 15, 17 (`fx_source` `api|manual`, `budget numeric(12,2) null`, owner-editable).
- `README.md`: open questions 1, 9 (partly) and 12 marked answered 2026-11-28.

**Checks:** headless Chrome via DevTools at true 375 and 1280 viewports, EN and AR, light and dark: dialog shots, error shot and Settings rows reviewed. Script behaviour checked: valid "5,000" saves 5000 and closes; 0, "-5", "abc" keep the dialog open with the error and focus on the field; empty saves no budget. No "SMS" or "CBE" rate label left (only the example bank message text in Review, which is not a rate label).

**Criteria not met or not fully checked:**
- Keyboard: the field is a native input in the normal tab order, but I did not run a tab-through test.
- AA contrast: not measured separately for the new text. It uses the same muted text token as the existing field help and preview text, which the 014 audit covered.
- README questions 2, 3, 4, 8, 11, 13 and 16 are NOT marked answered. The task lists them, but no answer for them is in the task brief, so I left them open rather than invent answers. Question 9 is marked partly answered (source only; the missing-month rule is still open). Question 11 is still open.

**Approval:** none recorded. Awaiting the user.

Approved by user 2026-11-28.
