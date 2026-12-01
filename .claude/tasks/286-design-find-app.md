# 286 — Design: "Find app" by name in the subscription-link dialog

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** done, approved by owner 2026-12-02
- **Depends on:** none
- **Can run in parallel with:** 287, 289
- **Files:** `docs/design/find-app/` (DESIGN.md + clickable prototype)

## Goal
Design a "Find app" button next to the Name field of the subscription-link dialog. It searches Brandfetch by the typed name and shows a results list. Picking a result fills Name and App website. The owner must approve before 288 starts.

## Context (read only these)
- `web/dialogs/subscription-link.js` L36-75 (fields, logo preview) and L119-125 (form layout)
- `web/ui.js` `field`, `listRow`, `avatar`, `notice`, `stateLoading`, `stateEmpty`, `stateError`; `web/combobox.js` header comment (option shape)
- `docs/design/subs-review-missing/DESIGN.md` (case D flow), `docs/design/redesign/DESIGN.md`, `web/tokens.css`
- `.claude/skills/ui-ux-standards/SKILL.md`

## Planner decisions (do not reopen)
- Network only on an explicit button press. Nothing is sent on open or while typing.
- Results show a **letter avatar** (`avatar({ name })`), the brand name and its domain. Do **not** show Brandfetch icons (no `cdn.brandfetch.io`, no `img-src` change).
- Picking a result fills Name and App website only. No logo is saved; the Mac sync fetches it later from the website.
- The results list reuses existing shared components (`listRow` + `avatar`, or `combobox` if it fits). No new forked picker. If a needed option is missing, the design names the option to add to the shared component.
- If no Brandfetch client ID is set, the button is not shown.

## Acceptance criteria
- [ ] `docs/design/find-app/DESIGN.md` and `prototype.html` exist. The prototype follows the same rules as earlier prototypes: CSP meta, no inline script or style, no network, made-up data.
- [ ] The design covers these states, each reachable from the prototype bar: idle, searching, results (1 and many), no results, network error, rate limited (HTTP 429), timeout, and the button with an empty Name.
- [ ] Every state lets the user close the list and type Name and website by hand.
- [ ] Privacy note text near the button says the name is sent to Brandfetch only when you press the button. EN and AR text is given, and the AR layout is RTL.
- [ ] Keyboard and screen reader: button label, results list role, focus after pick (default: back to Name), and an `aria-live` status for loading, count and errors.
- [ ] Lists the exact shared components used and any option added to them.
- [ ] Owner approval line recorded at the top of DESIGN.md before 288 starts.

## Out of scope
- Production code. Review screen rows (task 289). Mac sync.

## Result
Design done: `docs/design/find-app/DESIGN.md` + `prototype.html` (+ `.css`, `.js`). Approval line in DESIGN.md says PENDING; 288 must wait for a dated approval. Button sits under Name (via `field` `extra`); inline results panel (listRow + avatar); no shared-component option needed; uses `globe` icon (no `search` icon in sprite). Three owner questions at the end of DESIGN.md.
