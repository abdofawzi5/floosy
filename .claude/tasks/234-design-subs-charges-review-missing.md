# 234 — Design: subscription charges, last paid date, Review "what's missing"

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** done (owner approved 2026-12-01, all defaults)
- **Depends on:** none
- **Can run in parallel with:** 231, 232, 233
- **Owner approval:** required before tasks 235–240 start.

## Goal
Design three owner requests and build one clickable prototype for all of them in `docs/design/subs-review-missing/`:
1. **Charges per subscription:** a control on each Subscriptions row that shows that subscription's bank charges.
2. **Last paid date:** a stopped subscription shows the last date it was paid.
3. **Review "what's missing":** every item that needs the owner is grouped by what is missing. Each item opens a dialog that asks one simple question.

## Context (read only these)
- `docs/design/redesign/` (the calm redesign; the base style), `.claude/skills/ui-ux-standards/`
- `docs/design/subscription-logos/DESIGN.md` (Subscriptions list and link dialog), `docs/design/review-groups/DESIGN.md`, `docs/design/smart-data/PROPOSAL.md` (Review suggestions)
- `web/screens/subscriptions.js` `line()`:
  - tapping the row opens the link dialog (`dialogs/subscription-link.js`);
  - a pencil `.sub2-edit` opens the merchant rename dialog (`dialogs/merchant-edit.js`).
- `web/ui.js` shared components: `listRow`, `avatar`, `chipOf`, `dialogShell`/`dialogFooter`, `segmented`, `field`, `notice`, `card`, `stateEmpty`/`stateError`/`stateLoading`
- `web/combobox.js`
- `web/screens/transactions.js` `row()`. This is the transaction row, today local to that screen.

## Design questions to answer in DESIGN.md
### 1. Charges per subscription
- The control must not clash with the row tap (link dialog) or the pencil (rename). Pick one:
  - a separate icon button next to the pencil (`.sub2` already holds row + pencil);
  - an entry inside the link dialog.
  Give each control its own aria-label, and a touch target of at least 44px.
- What the list shows (proposal: a dialog with newest charges first; date, amount and status per charge; total paid). It reuses one shared transaction row (task 235 pulls `row()` out of `transactions.js`). Tapping a charge: open the transaction detail, or do nothing?
- Which charges belong to a row:
  - `merchant_id` + `currency`;
  - for a merchant shared by several links (App Store, `r.shared`), also the `amount`. A shared merchant with a price change then loses older charges; state the rule.
  - Orphan links (no merchant) have no charges, so they get no control (or a disabled one).
  - Which kinds count (charge only, or also declined attempts)?
- States: loading, empty ("No charges yet"), error with retry. EN/AR, RTL, light/dark.

### 2. Last paid date
- `subscriptions.last_charge` (a date) is already in the row data. For status `Probably stopped` (and maybe `Failing (declined)`), meta line 2 shows "Last paid {date}" in place of the renew text.
- Confirm the wording, and whether "Failing" shows the last *successful* charge. That needs the charges query, so propose keeping it to `Probably stopped` + `last_charge`.

### 3. Review "what's missing"
Cases found in the code (planner list; confirm, cut or add):

| # | Case | Source of truth | One question | Writes |
|---|---|---|---|---|
| A | Uncategorised merchant (today's whole Review) | `v_review` | "What category is {merchant}?" (keep "Suggested: like X", rules, bulk) | `merchants.category_id` (+ `rules`) |
| B | Subscription link with no website | `subscription_links.app_domain is null` (3 of 14 today, so no logo is possible) | "What is the website of {name}?" | `subscription_links.app_domain` |
| C | Subscription merchant with no website/logo | `merchants.app_domain is null` for a detected subscription's merchant that has no link logo | "What is the website of {merchant}?" | `merchants.app_domain` (same as the merchant dialog's domain field) |
| D | Detected subscription not linked | `needsLook`: `!r.orphan && !r.link` ("Not linked to an app") | "Is {merchant} a subscription? Which app?" Yes opens the existing link dialog prefilled. "No" needs storage that does not exist; flag it as an owner decision (would need a migration). | `subscription_links` insert |
| E | Price differs from plan | `matchLinks` `r.differs` | "{name} now charges {amount}. Update the plan price?" Yes/No | `subscription_links.amount` |
| F | Link with no billing cycle | `noCycle` (orphan link, no cycle) | "How often is {name} billed?" (segmented: Weekly…Yearly) | `subscription_links.cycle` |
| G | USD charges with no rate | `v_transactions.rate_pending` / month with no `rates` row | "What was the USD rate in {month}?" | `rates` (same as Settings > Rates) |

- Grouping: one section per case, with a count and a plain title ("Needs a category", "Needs a website", …), in a fixed order (A first). The nav badge: does it count all cases or only A (today `refreshBadge` counts `v_review` only)?
- One shared dialog component (task 239), "ask one question". Its parts:
  - title = the question;
  - one control, picked by option: category combobox, domain text input, yes/no, segmented choice, number;
  - Save / Skip;
  - a "Next" flow that walks the whole group one item at a time.
  It holds no case-specific text or data; the screen passes them.
- Domain validation must be the same rule as `merchants_app_domain_check` (lowercase host only, no `https://`). Error text is shown under the field.
- Empty state when nothing is missing at all.

## Acceptance criteria
- [ ] `docs/design/subs-review-missing/DESIGN.md` answers every question above. It lists the final cases (A–G, cut or kept, with reasons) and names every shared component used or changed.
- [ ] `docs/design/subs-review-missing/prototype.html` is clickable. It shows:
  - the Subscriptions row with the charges control, the charges dialog and its states;
  - a stopped row with "Last paid";
  - the Review screen grouped by case;
  - the one-question dialog for each kept case, including errors.
  All of it in EN/AR, light/dark, loading/empty/error.
- [ ] The prototype uses `web/tokens.css`, a CSP meta tag, no inline script or style, no network, and only made-up merchants, amounts and dates (no real SMS text, amounts or card numbers).
- [ ] Open owner questions are listed at the top of DESIGN.md (at least: D "not a subscription" storage, G in or out, badge scope).
- [ ] Owner approval is recorded in this task's Result and at the top of DESIGN.md. Then adjust 235–240 if the design changed scope (for example, drop 240's case G).
- [ ] Task Status and Result are updated, and one WORKLOG entry is appended with `>>`.

## Out of scope
- Production code. Migrations (if "No, not a subscription" needs storage, propose it as a follow-up task).

## Result
2026-12-01 designer: delivered `docs/design/subs-review-missing/` (`DESIGN.md`, `prototype.html`, `prototype.css`, `prototype.js`). Owner approval not yet given; 235-240 stay blocked. Cases kept: A, B, D, E, F, G; C cut (overlaps B and D). Owner questions are at the top of DESIGN.md: D "not a subscription" storage, G in or out, badge scope, tap on a charge, declined in list, last-paid on Failing. Checked in headless Chrome: no JS errors, EN/AR, light/dark render.
