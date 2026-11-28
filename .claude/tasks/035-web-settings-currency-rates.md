# 035 — Web: Settings (appearance, default currency, rates)

- **Role:** executor
- **Complexity:** normal   → model: sonnet
- **Status:** done (unverified in browser)
- **Depends on:** 026
- **Can run in parallel with:** 027, 028, 031, 033, 034

## Goal
The `#settings` screen with Appearance and Default currency + rates, and the mount point for categories and tags (036).

## Context (read only these)
- `docs/design/dashboard/DESIGN.md` → Settings (014) items 1–2
- `docs/design/dashboard/prototype.html` (Settings markup, rate dialog)
- Task 017 → Design
- `web/data.js`, `web/ui.js`, `web/prefs.js`, `web/format.js`, `web/api.js`

## Files
- `web/screens/settings.js`
- Stub `web/screens/settings-catalog.js` exporting `render(el)` (036 fills it).

## Behaviour
- Appearance: Language and Theme segmented controls, same effect as the top-bar toggles (via `prefs.js`).
- Default currency select (EGP, USD) → `update settings set default_currency`; `dataChanged()`.
- Rates used (EGP per 1 USD): one row per month from `v_month_rates` with rate, source ("Online rate" / "By hand", wording from 047), and an "estimate" or "no rate" note; Add rate / Edit rate opens a one-field dialog → upsert `fx_rates (currency 'USD', month first day, egp_per_unit, source 'manual')` (insert for a new month, update for an existing one). A hand rate replaces an `api` rate and is never overwritten by the sync.
- Rate validation: a number > 0 with up to 4 decimals, inline error.

## Acceptance criteria
- [ ] Switching to USD converts Overview (028) on the next render; switching back restores EGP.
- [ ] Adding a rate for an estimated month clears its estimate flag on Overview and in the table.
- [ ] No delete control for rates.
- [ ] EN/AR, light/dark, 375 and 1280, keyboard operable.
- [ ] Only the two files above changed.

## Out of scope
- Fetching rates (044). Categories and tags (036).

## Result
<!-- Filled by the agent when done. -->
Files: `web/screens/settings.js` (rewritten), `web/screens/settings-catalog.js` (new stub, `render(el)`; 036 fills it). No CSS added (existing `.settings .setrow .tbl .seg .field .dlg-*` cover it). `web/prefs.js` not changed.
- Appearance: language/theme segmented via `setLang` / `setTheme`; theme change also dispatches `floosy:lang` so app.js re-renders the top bar (met, by code reading).
- Default currency: `settings.update({default_currency}).eq('id', true)` then `dataChanged()` (met; Overview conversion depends on 028).
- Rates: table from `v_month_rates` (cached `load()`), source from a `fx_rates` select; Add = insert, Edit = update, always source 'manual'; "Estimate: uses …" / "No rate" chips; regex validation `>0`, max 4 decimals, inline error; no delete control (met).
- Estimate flag clears after save via `dataChanged()` which invalidates the cache and re-renders.
- Unverified: no browser run, no live API. Only `node --check` passed. 375/1280, RTL, keyboard checked by structure only (native dialog, buttons, labelled fields).
- Risk: months shown are only those in `v_monthly_totals` (a month with no transactions has no row, so no rate can be added for it). Theme change uses the `floosy:lang` event as a re-render hook.
- Shared changes wanted: none. Optional: app.js could expose a `floosy:theme` event.
