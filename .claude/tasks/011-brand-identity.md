# 011 — Brand identity + logo concepts

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** approved by user 2026-11-28 (concept B, Faa); tokens synced
- **Depends on:** none
- **Can run in parallel with:** anything that does not touch `docs/brand-guidelines.md` or `docs/design/brand/`

## Goal
Define Floosy's brand (voice, palette, type, logo) and show logo concepts for the user to pick from. The user approves before anything else uses the brand.

## Decided with the user (2026-11-28)
- Personality: **calm and trustworthy**. Clean, quiet, confident, like a bank you trust.
- Logo: **wordmark plus icon**. The icon must work alone as an app icon at 16–1024 px.
- Culture: **bilingual first**. The Arabic (فلوسي) and Latin (floosy) lockups get equal weight. "Floos" is Arabic for money. The users are in Egypt.
- Colours: **new palette**. Do not reuse the dashboard's slate/blue. Updating the dashboard design is a later task, not this one.

## Inputs
- Brand skill: `/Users/abdofawzi5/.claude/plugins/cache/ui-ux-pro-max-skill/ui-ux-pro-max/2.15.0/.claude/skills/brand/`
  - Template: `templates/brand-guidelines-starter.md`
  - References: `references/visual-identity.md`, `voice-framework.md`, `color-palette-management.md`, `typography-specifications.md`, `logo-usage-rules.md`
- Product context: `CLAUDE.md` (first paragraph) and `docs/ARCHITECTURE.md` (overview only)

## Deliverables
1. `docs/brand-guidelines.md`, built from the starter template. It holds the voice, messaging, palette (hex values, roles, WCAG AA contrast pairs), and type (one Latin and one Arabic family, both free, e.g. Google Fonts, matched in weight and x-height). It also holds the logo usage rules.
2. `docs/design/brand/logo-concepts.html`: one self-contained page with **3 distinct logo concepts**, drawn as inline SVG. Each concept shows:
   - the Latin lockup, the Arabic lockup, and a stacked bilingual lockup
   - the icon alone at 16, 32, 64, and 180 px
   - the logo on light and on dark backgrounds
   - a one-line rationale
3. `docs/design/brand/README.md`: a short summary and the open questions for the user.

## Acceptance criteria
- [ ] All three concepts are clearly different (e.g. a coin or currency mark, a letterform, an abstract mark). They are not colour swaps of one idea.
- [ ] Every Arabic text joins and reads right to left correctly in the rendered page. Use an Arabic web font or hand-drawn paths, not shaped Latin glyphs.
- [ ] The icon stays legible at 16 px.
- [ ] Every palette text/background pair in the guidelines meets WCAG AA contrast (4.5:1), and the doc states the ratio for each pair.
- [ ] No real SMS text, amounts, or card numbers appear anywhere.
- [ ] No production code is changed. Do not run `sync-brand-to-tokens.cjs` yet; that runs after approval.

## Result
Delivered 2026-11-28: `docs/brand-guidelines.md`, `docs/design/brand/logo-concepts.html`, `docs/design/brand/README.md`.
Concepts: A Sikka (coin + f), B Faa (Arabic ف, gold dot), C Horizon (abstract arcs + gold sun).
Palette: teal #0B5D4F, gold #E8B84A, paper #FBF8F3, ink #17302B. Fonts: IBM Plex Sans + IBM Plex Sans Arabic.
Criteria: all met by design; contrast table computed (every text pair >= 4.5:1; gold #E8B84A is graphic-only, 4.23:1 on teal). Checked render once in headless Chrome (Latin and Arabic join, 16px legible). Not approved yet: no approval line recorded, sync-brand-to-tokens.cjs not run.

Approved by user 2026-11-28: concept B (Faa). Palette, fonts and tagline not objected to; accepted as drafted.
