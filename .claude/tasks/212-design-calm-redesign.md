# 212 — Design: calm, easy redesign direction + prototype

- **Role:** designer
- **Complexity:** complex   → model: opus (decides all downstream UI work)
- **Status:** done
- **Depends on:** 211, 206
- **Can run in parallel with:** none
- **Owner approval:** Owner approves direction and prototype.

## Goal
Propose one redesign direction that is "easy to use, visually relaxing" and fixes AUDIT.md P0/P1, with a clickable prototype of the key screens.

## Context (read only these)
- docs/design/ui-audit/AUDIT.md, .claude/skills/ui-ux-standards/, .claude/skills/ui-ux-first/SKILL.md, web/tokens.css, docs/design/brand/, docs/design/dashboard/DESIGN.md, docs/design/subscription-logos/DESIGN.md

## Acceptance criteria
- [ ] `docs/design/calm-redesign/DESIGN.md`: chosen style (from the skill catalogue) and why; token changes (colour, spacing, type, radius, elevation, motion) as a diff against `web/tokens.css` names; component inventory (existing shared components to change, new ones); per-screen layout notes.
- [ ] `prototype.html`: Overview, Transactions, Subscriptions, Review, Settings in light/dark and EN/AR (RTL), made-up data, WCAG 2.2 AA contrast checked for every token pair.
- [ ] "Build split" section mapping work to tasks 213–220 (adjust titles there if needed).
- [ ] Owner approval recorded in Result before any build task starts.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Production code.

## Result
Designer, 2026-12-01. **Awaiting owner approval; no build task (213-220) may start until the approval line is in DESIGN.md.**
- Files: `docs/design/redesign/DESIGN.md`, `docs/design/redesign/prototype.html` (folder is `redesign/`, not `calm-redesign/`, per the main session; 213-220 now point there).
- Style: Calm minimal (ui-ux-pro-max "Minimalism & Swiss Style", rtl full); tool default Glassmorphism rejected (contrast, noise, fonts).
- AUDIT open items decided: green hero fill dropped; conic swatch and skeleton gradient dropped; popover shadow kept as the only shadow token (`--elevation-popover`); `--space-12` added; "Latest bank SMS: <time>" cue from newest bank-row `occurred_at` in `v_transactions` (no schema change); real "Last synced" deferred (needs an `ingest()` change).
- Logo slot included for task 199 (runs after this): shared `avatar` with fallback link logo, merchant logo, owner-picked Lucide icon, first letter; only `data:image/(png|x-icon|gif|jpeg|webp);base64` URLs; CSP `img-src 'self' data:` unchanged. 199's Context now points to it.
- Checked: headless Chrome scripted run. Contrast for every token pair, light and dark, all pass AA (table in DESIGN.md). No target under 24px; no 320px overflow in any screen/state/theme/language; flows tested: assign + Undo, bulk assign, dirty dialog backdrop, delete + Undo, filters to hash, logo fallback levels, switch focus, tab arrow keys. Screenshots at 1280 and 375 reviewed.
- Build tasks 213-220: path fixed, scope line added to each Goal, 213 retitled "tokens, base styles and shell".
- Open questions for the owner: listed in DESIGN.md (language/theme moved to Settings, Undo in Review, donut into "More detail", SMS-time cue, "Regret" wording).
- Made-up data only. No production code touched. Not committed.
- **Revision 1 (owner feedback, 2026-12-01), still awaiting owner approval:**
  - Decided and applied: language/theme switches only in Settings > View and Login (Login screen added to the prototype); Review keeps no-undo (Undo removed there; cash-expense delete keeps Undo).
  - Review: compact rows in one card (about 68px per merchant, was a card of about 350px); category picker is the shared combobox pattern (icon + colour per option, always searchable, EN+AR search) in rows, bulk bar and every other picker; no native select left in the prototype.
  - Subscriptions: summary "What you pay" (Monthly cost and Yearly cost per currency, cycle factors, yearly-billed plans named, stopped left out) and "Renewing in the next 7 days"; data-source table (subscription_links amount/currency/cycle/next_renewal, else detected subscriptions) in DESIGN.md; "Renewing soon" filter dropped.
  - Still open: Q3 donut placement, Q4 SMS-time cue, Q5 "Worth it?" (defaults kept).
  - Re-checked headless: contrast 36 pairs x 2 themes, 0 fail; no 320px overflow in any screen/state/theme/language incl. Login; flows: combobox mouse/keyboard/search/Esc, picker inside dialog, assign warning, assign without Undo, bulk, Details, delete + Undo, filters to hash, login validation, subscription totals (EGP 508.98 / 6,107.76; USD 30.48 / 365.75) verified by hand.
  - Tasks updated: 213, 214, 217, 218, 220 scope lines.
