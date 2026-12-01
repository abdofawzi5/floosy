# 199 — Design: subscription logos and App Store link details

- **Role:** designer
- **Complexity:** normal   → model: sonnet (UI for one screen, reuse existing parts)
- **Status:** done
- **Depends on:** 198
- **Can run in parallel with:** none
- **Owner approval:** Owner approves the design and prototype.

## Goal
Design how Subscriptions shows each subscription's app/company logo and, for linked ones, name, plan, cycle and next renewal from `subscription_links`. Includes how the owner sets the domain and edits a link.

## Context (read only these)
- docs/design/subscriptions/DESIGN.md + prototype (task 071: names, app logos already designed for merchants), web/screens/subscriptions.js, web/dialogs/merchant-edit.js, web/icon-lib.js, web/dialogs/icon-picker.js
- Existing data: `merchants.logo_data` (sync-filled from `app_domain`, data: URI, no SVG). Problem: every Apple subscription shares one merchant, so the logo must come from the link's `app_domain`.
- Logo source decision to record in DESIGN.md (planner default, change only with reason): reuse the Mac sync logo step (only the domain leaves the Mac, stored as data: URI, CSP `img-src 'self' data:` unchanged, no hotlinking). Browser never fetches third-party images. Fallback order: link logo, merchant logo, owner-chosen Lucide icon (icon-picker), first letter.
- Follow `.claude/skills/ui-ux-first`. One shared logo/avatar component; no screen copies.
- Align with the calm redesign logo slot (task 212): docs/design/redesign/DESIGN.md "Logo slot" (`avatar` component, fallback order, data: raster only, status chips per link state).

## Acceptance criteria
- [ ] `docs/design/subscription-logos/DESIGN.md` + clickable `prototype.html` (made-up apps and prices only), light/dark, EN/AR (RTL).
- [ ] States covered: logo, no logo yet (fallback), linked with renewal, linked but no SMS charge yet, unlinked detected subscription, price changed (link no longer matches).
- [ ] Names the shared component(s) to add or extend and the data each needs.
- [ ] Owner approval recorded in Result before any build task starts.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Production code.

## Result
Designer, 2026-12-01. Wrote `docs/design/subscription-logos/DESIGN.md` and `prototype.html` (no production code touched). Aligned to the approved redesign (avatar, fallback order, chips, list row, summary unchanged). Covers all required states (logo, merchant logo, picked icon, letter fallback, linked with renewal, linked no charge yet, unlinked detected, price changed, probably stopped), light/dark, EN/AR, loading/empty/error. Names the new `subscriptionLinkDialog` and the reuse of `avatar`. Checked: prototype JS parses, screenshots in light, dark, RTL, no overflow in the dialog at 320px.
**Revision 2 (2026-12-01):** owner decisions applied: keep both edit dialogs (row pencil opens merchant-edit), price-change merge approved, icon choice dropped, merchant logo skipped for shared merchants. Scope lines of 200 and 203 updated.
**Owner approval: PENDING (revision 2).** Open decisions are listed in DESIGN.md "Decisions for the owner" (6 items). Left: record `Approved:` line in DESIGN.md and here before 200/203 start.
