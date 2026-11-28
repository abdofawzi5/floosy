# 014 — Dashboard: charts, Settings, categories and tags

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** approved by user 2026-11-28
- **Depends on:** 013 (approved 2026-11-28)
- **Can run in parallel with:** nothing that touches `docs/design/dashboard/`

## Goal
Extend the approved prototype in `docs/design/dashboard/` with charts on Overview, a Settings screen, customizable categories and tags, and tagging of transactions. Keep everything that is already approved, and change only what these features need.

## Decided with the user (2026-11-28)
### Charts (on Overview, not a separate screen)
1. **Spending this month vs pace:** a cumulative line by day, with the straight-line forecast dashed to month end.
2. **Last 6 months:** bars of total spending per month, with the selected month highlighted.
3. **By category:** horizontal bars, largest first. They replace the plain category list rather than repeating it.
4. **Category share pie/donut:** each category's share, showing **percent and amount** (e.g. `Groceries · 32% · EGP 4,820`). Use each category's own colour. Group small slices (under ~3%) into "Other". Give the legend or labels a text equivalent; colour must never be the only cue.
- All charts use category or brand colours from tokens. They work in EN/AR (bars and axes mirror in RTL; Western digits) and in light/dark. Each chart has a text summary for screen readers and an empty state. Use made-up data that adds up to the Overview totals.
- Follow the `dataviz` skill for chart form, colour and marks.

### Settings screen (new route `#settings`)
- **Default currency** (EGP today). Changing it converts all totals and charts into the new currency using saved rates; stored amounts are unchanged. Show which rate is used, and what happens when a rate is missing.
- **Categories:** add, edit, disable. There is **no delete**. Each category has a name (EN + AR), an **icon** and a **colour** (the icon is drawn in that colour). Disabled categories are hidden from pickers but stay on old transactions and in history and charts, marked "disabled". The user can re-enable them.
- **Tags:** add, edit, disable. There is **no delete**. Each tag has a name (EN + AR) and a **colour**. Disabled tags behave the same way as disabled categories.
- Colour choices come from a fixed, curated palette that passes contrast in light and dark mode, not a free picker. Icons come from one icon set.
- Language and theme can stay in the top bar; Settings may repeat them.

### Tags on transactions
- A transaction can have **many tags** (the user didn't answer; this is the default, flagged as an open question).
- Tag single transactions from the transaction detail. Tagging several selected transactions at once is optional; propose it if it fits.
- **Tag a category:** all its transactions inherit the tag. When the user adds a tag to a category, **ask: "Apply to past and future transactions, or only future ones?"** Inherited tags look different from hand-added ones (e.g. an outline chip) and say where they came from. Removing a tag from a category asks the same past-or-future question.
- Transactions can be filtered by tag. Overview may show spend by tag if it fits; keep it optional.

## Context (read only these)
- `docs/design/dashboard/DESIGN.md`, `prototype.html`, `prototype.css`, `README.md` (the approved design you extend)
- `docs/brand-guidelines.md`, `assets/design-tokens.css`
- `supabase/migrations/` (column names only)

## Deliverables
- Update `prototype.html`, `prototype.css`, `DESIGN.md` and `README.md` in `docs/design/dashboard/`.
- In `DESIGN.md`, extend **"Data changes needed"** with:
  - category `icon`, `color`, `disabled` and EN/AR names
  - a tags table
  - transaction↔tag and category↔tag links
  - how inherited tags are stored for past vs future
  - the default-currency setting
  - how conversion uses rates
  Do not write migrations.
- In `README.md`, add open questions: many tags per transaction (assumed yes); how currency conversion works for months that have no rate; anything else you had to assume.

## Acceptance criteria
- [ ] All four charts are on Overview and add up to the Overview totals; the pie shows percent and amount per category.
- [ ] Settings has default currency, plus categories and tags with add/edit/disable and no delete control anywhere.
- [ ] Categories have an icon and a colour; tags have a colour; both show in Transactions, Review and the charts.
- [ ] Tagging a category asks past+future vs future only; inherited tags are visibly different.
- [ ] Every new screen, dialog and chart works in EN/AR, light/dark, at 375px and 1280px, with the keyboard, and with touch targets ≥ 44px and AA contrast.
- [ ] The prototype uses made-up data only; no production code or migration is changed.

## Result
Designer, 2026-11-28. Updated `docs/design/dashboard/` prototype.html, prototype.css, DESIGN.md, README.md. Not approved.
- Charts on Overview: pace line with dashed forecast, last 6 months bars, ranked category bars (replace the list, budget kept as tick + chip), donut with legend (percent + amount; under 3% grouped; hidden under 3 slices). Table twin on 1 and 2, empty state each, drill-down to Transactions.
- Settings `#settings`: appearance, default currency + rates table (nearest earlier rate = estimate; none = cannot show), categories and tags with add/edit/enable-disable, no delete. 10 curated colours validated with the dataviz script; 16 icons.
- Tags: toggle chips on transaction detail, filled vs dashed outline chips (inherited), Tag filter, category tags with inline "past and future / only future" question (storage: `category_tags` with `since`/`until`).
- Checked in headless Chrome at 375 and 1280, EN/AR, light/dark: no text under 4.5:1, no horizontal overflow, no new target under 44px, no console errors.
- Not met / unverified: no screen reader run; Review per-merchant checkbox is 24px (pre-existing); optional bulk tagging and spend-by-tag not built (proposed); Arabic copy unreviewed.

Approved by user 2026-11-28. README open questions 8-20 not answered; designer assumptions stand until the user says otherwise.
