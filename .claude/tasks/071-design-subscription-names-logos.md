# 071 — Design: subscription names, app logos and grouped transactions

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** none
- **Can run in parallel with:** 072, 073, 074, 075, 077 (different files; writes only docs/design/subscriptions/)

## Goal
Design the Subscriptions screen changes (user request 2026-11-29): each subscription shows the owner's display name and an app logo, can be renamed and given an app domain, and expands to list every transaction of that merchant with total paid and price changes. **The user approves before 078 starts.**

## Context (read only these)
- web/screens/subscriptions.js (current screen: cost card, attention, increases, renewals sections; `line()` per row)
- docs/design/dashboard/DESIGN.md → Subscriptions, and the tokens/brand rules it points to
- CLAUDE.md → "One component per UI element": reuse `openDialog` (web/ui.js), chips, `stateLoading/Empty/Error`, and the category icon renderer; do not invent a second dialog or list style.

## Decisions already made (do not reopen)
- Name: free text, stored per merchant, shown everywhere the merchant appears; empty name falls back to the raw merchant id. Raw id stays visible as secondary text when it differs from the name.
- Logo: from an app domain the owner types (e.g. `example.com`). The Mac sync fetches it later, so a newly set domain shows the fallback until the next sync: say so in the dialog. Fallback = the merchant's category icon. Logo is decorative (`alt=""`); the name is the label.
- Edit: one dialog with two fields (name, app domain), Save / Cancel, inline validation messages. Domain empty = no logo.
- Grouped transactions: expand/collapse per subscription (disclosure, `aria-expanded`), lazy-loaded. Shows: total paid per currency (currencies never added together), the price history (each change: old → new, date), and the transaction rows newest first. A row opens the transaction detail dialog (task 032). No separate Transactions merchant filter.

## Acceptance criteria
- [ ] `docs/design/subscriptions/DESIGN.md` covers: row anatomy (logo or fallback icon, name, raw id, amount/cycle, chip), edit dialog (fields, max lengths 80 name / 253 domain, error texts, "logo appears after the next Mac sync" hint), expanded group (totals, price history, rows, loading/empty/error states), where the edit button sits (target >= 44px).
- [ ] Every new text in EN and AR; RTL layout described (logo side, chevron direction). Merchant ids and domains render `dir="ltr"`.
- [ ] Light and dark; 375 px (dialog is the bottom sheet) and 1280 px.
- [ ] Clickable prototype `docs/design/subscriptions/prototype.html` using made-up merchants and amounts only (no real SMS data), CSP-safe for the real build: no innerHTML, no inline style, logo shown as `<img src="data:image/png;base64,...">`.
- [ ] Lists which shared components are reused and any option a component needs added (do not fork).
- [ ] Result records the user's approval (quote) or the requested changes.

## Out of scope
- Code under web/. Other screens' look (transactions/review only swap the text to the name; no design needed).

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->
Files: docs/design/subscriptions/{DESIGN.md,prototype.html,subs.css,subs.js,logos.js} (reuses ../dashboard/prototype.css). Checked: `node --check subs.js` only; no browser, so click-through (expand, edit validation, RTL, dark, 375/1280) is unverified. Approval: by delegation 2026-11-29, owner waived review (no owner quote). Open: a subscription renewing after 30 days shows in no section (suggest "All subscriptions"); needs owner decision.

- 2026-11-29 manager: owner go-ahead / approval quote (owner, 2026-11-29, relayed in the manager brief): "continue until you finish everything, don't wait for my approval or review". The brief allows applying 009–018 after tests and opus review pass.
