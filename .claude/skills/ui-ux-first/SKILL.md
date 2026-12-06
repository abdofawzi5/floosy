---
name: ui-ux-first
description: Design UI/UX before implementing — understand users and flows, generate a design system with ui-ux-pro-max, build a clickable HTML prototype, show it to the user and get approval, then hand off to implementation. Use before building or changing any screen, page, component or user flow.
---

# UI/UX first — design → demo → approve → build

**No production UI code until the user has approved a prototype.**

All output goes in `docs/design/<feature>/`.

## 1. Understand (ask, briefly)
- Who uses it, and what are they trying to get done?
- Which screens/pages, and the main user flow (step by step)?
- Platform and constraints: web/mobile/desktop, existing design system or brand, dark mode, languages (RTL?).
If anything important is unknown, ask in one short message — or use `grill-me` for bigger features.

## 2. Design system
- If `docs/design/design-system/MASTER.md` exists, reuse it — consistency first.
- Otherwise run the `ui-ux-pro-max` skill to generate one (style, palette, typography, effects,
  anti-patterns, checklist) and save it to `docs/design/design-system/MASTER.md`.

## 3. Design the feature → `docs/design/<feature>/DESIGN.md`
- User flow (numbered steps) and the list of screens.
- For each screen: layout, components, content hierarchy, primary action.
- **Every state:** empty, loading, error, success, long content, no permission.
- Responsive behaviour (mobile → desktop).
- Accessibility: contrast ≥ 4.5:1, keyboard navigation, focus visible, labels on inputs, touch targets ≥ 44px.
- Copy: clear button labels and error messages.

## 4. Prototype → `docs/design/<feature>/prototype.html`
- One self-contained HTML file (inline CSS/JS, no build step, no external calls except fonts if needed).
- Uses the design system's colours, fonts and spacing.
- Clickable: the main flow works (navigation between screens, buttons, form validation feedback).
- A small state switcher (e.g. buttons at the top) to show empty / loading / error / success.
- Fake data that looks real. Works at mobile and desktop widths.

## 5. Show it
Open the prototype for the user:
- In the Claude desktop app: open it in the browser pane (preview the file), or publish it as an artifact.
- Otherwise: `open docs/design/<feature>/prototype.html` (macOS) / `xdg-open` (Linux).
Give a 3–5 line summary of the design decisions, and ask: **"Approve, or what should change?"**

## 6. Iterate → approve
- Apply feedback to DESIGN.md and the prototype; show it again.
- On approval, add to the top of DESIGN.md:
  `**Approved:** YYYY-MM-DD — <what was approved, any notes>`
- Append a WORKLOG entry.

## 7. Hand off
The executor builds from the approved DESIGN.md + prototype. Production code must:
- reuse existing components first, then build new ones from the design system tokens;
- use the framework's Material Design components (themed from the tokens) and Tailwind for layout and responsiveness;
- split the design into pages and one-job components; data and logic go to services, server state to the state-management package (see `code-quality` §5);
- mark in DESIGN.md which data card each piece of data belongs to, so an update refreshes only that card;
- implement every state from step 3;
- match the prototype — the verifier compares them.
