# Floosy Brand Guidelines v0.1

> Last updated: 2026-11-28
> Status: **Logo approved 2026-11-28: concept B, Faa** (Arabic ف as one stroke, dot as gold coin; see `docs/design/brand/logo-concepts.html`). Palette, type, voice and tagline accepted as drafted; open to revision.

## Quick Reference

| Element | Value |
|---------|-------|
| Primary Color | #0B5D4F (Deep Teal) |
| Secondary Color | #17302B (Ink) |
| Accent Color | #E8B84A (Gold, graphics only; Gold Text #8A5A0B for text) |
| Latin font | IBM Plex Sans |
| Arabic font | IBM Plex Sans Arabic |
| Voice | Calm, trustworthy, plain |
| Names | Latin `floosy` (always lowercase) · Arabic `فلوسي` |

"Floos" (فلوس) is Arabic for money. Floosy turns bank SMS into a clear picture of your spending. Users are in Egypt; Arabic and Latin have equal weight.

---

## 1. Colour palette

Light theme is the default. All ratios are WCAG 2.1 relative luminance, computed.

### Core

| Name | Hex | Role |
|------|-----|------|
| Deep Teal | `#0B5D4F` | Primary: buttons, links, icon tile |
| Teal Dark | `#084539` | Hover/pressed, headings on tint |
| Mint Tint | `#DDF0EA` | Selected rows, soft badges |
| Gold | `#E8B84A` | Brand accent in the logo, charts. **Never text.** |
| Gold Text | `#8A5A0B` | Warnings, gold-coloured text |

### Neutrals (light)

| Name | Hex | Role |
|------|-----|------|
| Background | `#FBF8F3` | Page (warm paper) |
| Surface | `#FFFFFF` | Cards, sheets |
| Text | `#17302B` | Body, headings |
| Text Muted | `#4F625D` | Captions, labels |
| Border | `#E4DED3` | Dividers (decorative, not text) |

### Semantic

| State | Hex |
|-------|-----|
| Success | `#1E7A4C` |
| Warning | `#8A5A0B` |
| Error | `#B3261E` |
| Info | `#2A6F8F` |
Always pair a colour with an icon or label; never colour alone.

### Dark theme

| Name | Hex | Role |
|------|-----|------|
| Background | `#0E1F1B` | Page |
| Surface | `#152A25` | Cards |
| Text | `#EDF3F0` | Body |
| Text Muted | `#A9BDB7` | Captions |
| Primary (on dark) | `#5CC4AE` | Links, buttons' fill |
| Gold | `#E8B84A` | Accent |

### Dashboard additions (derived tokens)

Dark semantic values are the light value mixed 50% with dark Text `#EDF3F0` (srgb). Ratios are on dark Surface `#152A25` / dark Background `#0E1F1B`.

| Token | Light | Dark | Dark ratio (surface / bg) |
|---|---|---|---|
| `success` | `#1E7A4C` | `#86B69E` | 6.62 / 7.48 |
| `warning` | `#8A5A0B` | `#BCA67E` | 6.40 / 7.23 |
| `error` | `#B3261E` | `#D08C87` | 5.60 / 6.33 |
| `info` | `#2A6F8F` | `#8CB1C0` | 6.59 / 7.45 |
| `accent-text` | `#8A5A0B` (5.92 / 5.59) | `#E8B84A` | 8.19 / 9.25 |
| `primary-hover` | `#084539` | `#7DD0BE` | 8.37 / 9.46 |
| `primary-tint` | `#DDF0EA` | `#234940` | fill, not text (Text on it 8.90) |
| `on-primary` | `#FFFFFF` (7.80 on primary) | `#0E1F1B` (8.10 on primary) | text on primary fill |
| `chart-gray` | `#647570` (4.86 / 4.59) | `#97ABA5` | 6.25 / 7.06 |
| `chart-other` | `#869390` (3.19 / 3.01) | `#718580` | 3.86 / 4.36 |

Light `chart-other` was darkened from the prototype mix (#929E9B, 2.77:1) to pass 3:1; it stays visibly lighter than `chart-gray`.

### Chart palette (`--pal-1..10`)

Ratios on card Surface. Light (`#FFFFFF`) then dark (`#152A25`).

| # | Light | Ratio | Dark | Ratio |
|---|---|---|---|---|
| 1 | `#6250D6` | 5.77 | `#9085E9` | 4.83 |
| 2 | `#2F7D1F` | 5.15 | `#0CA30C` | 4.50 |
| 3 | `#0B7FA0` | 4.61 | `#1C9BBD` | 4.66 |
| 4 | `#D4457F` | 4.24 | `#D55181` | 3.83 |
| 5 | `#A87200` | 4.14 | `#C98500` | 4.92 |
| 6 | `#A43FB5` | 5.31 | `#B565C4` | 4.05 |
| 7 | `#C9302C` | 5.33 | `#E66767` | 4.68 |
| 8 | `#0F8A5F` | 4.36 | `#199E70` | 4.44 |
| 9 | `#D9531F` | 4.03 | `#D95926` | 3.89 |
| 10 | `#2A78D6` | 4.42 | `#3987E5` | 4.15 |

### Contrast pairs (text on background)

| Foreground | Background | Ratio | Result |
|---|---|---|---|
| Text `#17302B` | Background `#FBF8F3` | 13.27:1 | AAA |
| Text `#17302B` | Surface `#FFFFFF` | 14.06:1 | AAA |
| Text Muted `#4F625D` | Background `#FBF8F3` | 6.12:1 | AA |
| Text Muted `#4F625D` | Surface `#FFFFFF` | 6.49:1 | AA |
| Deep Teal `#0B5D4F` | Background `#FBF8F3` | 7.36:1 | AAA |
| Deep Teal `#0B5D4F` | Surface `#FFFFFF` | 7.80:1 | AAA |
| Deep Teal `#0B5D4F` | Mint Tint `#DDF0EA` | 6.58:1 | AA |
| White `#FFFFFF` | Deep Teal `#0B5D4F` (button) | 7.80:1 | AAA |
| White `#FFFFFF` | Teal Dark `#084539` (hover) | 10.93:1 | AAA |
| Gold Text `#8A5A0B` | Background `#FBF8F3` | 5.59:1 | AA |
| Gold Text `#8A5A0B` | Surface `#FFFFFF` | 5.92:1 | AA |
| Success `#1E7A4C` | Background `#FBF8F3` | 5.03:1 | AA |
| Error `#B3261E` | Background `#FBF8F3` | 6.17:1 | AA |
| Info `#2A6F8F` | Background `#FBF8F3` | 5.26:1 | AA |
| Dark Text `#EDF3F0` | Dark BG `#0E1F1B` | 15.18:1 | AAA |
| Dark Text `#EDF3F0` | Dark Surface `#152A25` | 13.44:1 | AAA |
| Dark Muted `#A9BDB7` | Dark BG `#0E1F1B` | 8.65:1 | AAA |
| Dark Muted `#A9BDB7` | Dark Surface `#152A25` | 7.66:1 | AAA |
| Dark Primary `#5CC4AE` | Dark BG `#0E1F1B` | 8.10:1 | AAA |
| Dark Primary `#5CC4AE` | Dark Surface `#152A25` | 7.17:1 | AAA |
| Dark BG `#0E1F1B` | Dark Primary `#5CC4AE` (button text) | 8.10:1 | AAA |

Non-text only (need 3:1): Gold `#E8B84A` on Dark BG 9.25:1; on Deep Teal 4.23:1 (logo ring/dot, passes 3:1, fails 4.5:1, so never use as text).

---

## 2. Typography

One family pair, both free (Google Fonts, OFL), designed together so weight and x-height match.

```css
--font-latin: 'IBM Plex Sans', system-ui, sans-serif;
--font-arabic: 'IBM Plex Sans Arabic', 'Geeza Pro', system-ui, sans-serif;
--font-body: var(--font-latin), var(--font-arabic); /* browser picks by script */
--font-mono: 'IBM Plex Mono', ui-monospace, monospace; /* amounts in tables */
```

| Element | Size (desktop / mobile) | Weight | Line height |
|---|---|---|---|
| H1 | 36 / 28 | 600 | 1.25 |
| H2 | 28 / 24 | 600 | 1.3 |
| H3 | 20 / 18 | 600 | 1.35 |
| Body | 16 / 16 | 400 | 1.5 (Arabic 1.7) |
| Small | 14 / 14 | 400 | 1.5 |
| Caption | 12 / 12 | 500 | 1.4 |

Rules:
- Arabic needs extra line height (1.7 body) and no letter-spacing. Never letter-space Arabic.
- Latin and Arabic in the same line: use the same size and weight; Plex Arabic is drawn to match.
- Numbers: use Western digits (0-9) in amounts, as Egyptian banks do. Use tabular figures in tables.
- Wordmark: Plex Sans 600, `floosy` lowercase, tracking -2%. Arabic `فلوسي` in Plex Sans Arabic 600. Keep wordmarks as live text in a shaped font or as outlined paths; never retype by hand letter by letter (breaks joining).

---

## 3. Logo usage

The logo is an icon (rounded-square tile with a mark) plus a wordmark. The approved mark is concept B, Faa: the Arabic letter ف drawn as one calm stroke, its dot a gold coin.

| Variant | Use |
|---|---|
| Horizontal Latin | Headers, docs (icon left, `floosy` right) |
| Horizontal Arabic | RTL headers (icon right, `فلوسي` left, mirrored) |
| Stacked bilingual | Splash, onboarding, square spaces |
| Icon only | App icon, favicon, avatars |
| Monochrome | One-colour print, stamps |

- Clear space: at least half the icon tile's width on every side.
- Minimum size: icon 16 px (favicon), full lockup 96 px wide.
- Arabic and Latin lockups are equal weight; show the one that matches the UI language, the stacked one when unsure.
- Light backgrounds: teal tile, cream glyph. Dark backgrounds: cream tile, teal glyph.
- Don't: rotate, skew, add shadows or gradients, recolour outside the palette, outline the wordmark, put it on busy photos, set the Arabic in a Latin font or the reverse, uppercase `floosy`.

---

## 4. Voice and tone

| Trait | We are | We are not |
|---|---|---|
| Calm | Steady, unhurried | Alarmist, shouting |
| Trustworthy | Honest about what we know | Overselling, vague |
| Plain | Short, everyday words | Banking jargon |
| Respectful | Treats money as private | Judging spending |

| Context | Tone | Example |
|---|---|---|
| Onboarding | Warm, brief | "Your messages stay on your Mac." |
| Insight | Neutral, factual | "Food spending is up 12% this month." |
| Error | Calm, says what to do | "Sync paused. Check your connection and try again." |
| Success | Quiet | "Synced. 14 new transactions." |
| Arabic | Egyptian-friendly Modern Standard, no stiff formality | "تمت المزامنة." |

Avoid: seamless, revolutionary, "unlock", guilt words ("overspent!", "wasted"), exclamation marks in errors, fear about security. Never show real SMS text, amounts or card numbers in marketing or docs; use made-up samples.

Messaging line (draft, EN/AR): "Your money, made clear." / "فلوسك، واضحة."

---

## 5. Components (starter, for the later token sync)

| Type | Spec |
|---|---|
| Primary button | bg `#0B5D4F`, text `#FFFFFF`, radius 12px, min height 44px |
| Secondary button | transparent, text `#0B5D4F`, 1px `#0B5D4F` border |
| Cards | `#FFFFFF`, 1px `#E4DED3`, radius 16px |
| Icon tile | radius 23% of size |
| Spacing | 4 / 8 / 16 / 24 / 32 / 48 px |

## Changelog

| Version | Date | Changes |
|---|---|---|
| 0.1 | 2026-11-28 | Draft: palette, type, voice, logo rules. Logo pending. |
