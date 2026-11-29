# 104 — Design: Settings tabs and the Features panel

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design inside the approved system)
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** 063 (approved dropdown/segmented look), 052 (approved dialog look)
- **Can run in parallel with:** 097–103, 105–108, 150

## Goal
Design Settings as a tabbed screen — View (theme, language, default currency), Categories, Tags, Rates, Features — with room for later tabs (Subscriptions/logos, Import). Design the Features panel: every flag with name, one-line description and a switch. The user approves before 109.

## Context (read only these)
- docs/design/dashboard/DESIGN.md
- web/screens/settings.js, web/screens/settings-catalog.js (current layout only)
- .claude/skills/ui-ux-first/SKILL.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `docs/design/settings-tabs/DESIGN.md` + clickable prototype: tablist look at 375 px (scrollable tabs) and 1280 px, RTL mirror, light/dark.
- [ ] Deep link format fixed: `#settings?tab=view|categories|tags|rates|features`; unknown tab → View.
- [ ] Accessibility spec: `role=tablist/tab/tabpanel`, arrow keys move between tabs, Home/End, `aria-selected`, focus order.
- [ ] Features panel lists all 11 flags (`checkin`, `worth_it`, `letter`, `sub_watch`, `cash_check`, `fees`, `usd_view`, `trip_tags`, `heatmap`, `left_today`, `cash_shortcut`) with EN and AR name + one-line description; switch states; saving/error states.
- [ ] Shows where 067 (currency segmented control) sits in the View tab.
- [ ] User approval recorded in Result.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code in web/.

## Result
Design done 2026-11-29. Files: docs/design/settings-tabs/{DESIGN.md,prototype.html,tabs.css,tabs.js}. Tablist (375 scroll, 1280, RTL, light/dark), deep link `#settings?tab=view|categories|tags|rates|features` (unknown -> View, tab clicks replace the hash), ARIA tabs spec, Features panel with all 11 flags (EN/AR copy, saving/error/load states), 067 currency control placed in View under Appearance; USD segment disabled while `usd_view` is off (proposal). Rates table moves to the Rates tab.
Checked: node --check, headless Chrome screenshots. Needs human click-through: keyboard nav, saving/error rows, hashchange, screen reader.
Approval: PENDING. Not recorded: the user's own approval is required; the delegation note came from an agent message, not the user.

- 2026-11-29 manager: approval recorded by the manager. The owner said on 2026-11-29 (relayed in the manager brief): "continue until you finish everything, don't wait for my approval or review". Proposal accepted as default: while usd_view is off, the USD segment is disabled with a link to Features. Owner may revisit.
