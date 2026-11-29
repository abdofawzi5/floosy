# 122 — Design: subscription watch

- **Role:** designer
- **Complexity:** normal   → model: sonnet (design inside the approved system)
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** 071 (approved subscriptions look)
- **Can run in parallel with:** other design tasks 120–125, 151; any build task (writes only its design folder)

## Goal
Design subscription alerts (flag `sub_watch`): price rise (uses previous_price), new recurring charge, stopped-then-returned, and a cancel-candidates list. The user approves before any build task that depends on it.

## Context (read only these)
- docs/design/dashboard/DESIGN.md
- .claude/skills/ui-ux-first/SKILL.md
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] `docs/design/subscription-watch/DESIGN.md` + clickable prototype, 375 px and 1280 px, RTL, light/dark, empty/loading/error states.
- [ ] Alert wording with made-up examples; dismiss behaviour (session-only unless the user asks otherwise).
- [ ] How cancel candidates are chosen is listed on screen (e.g. price rose, rated 👎 when `worth_it` is on, not used…).
- [ ] States what the screen does when its flag is off (nothing shown) and names the flag.
- [ ] User approval recorded in Result.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Code in web/.

## Result
Files: docs/design/subscription-watch/{DESIGN.md,prototype.html,watch.js,watch.css}. Reuses (read-only) dashboard/prototype.css, subscriptions/subs.css, subscriptions/logos.js.
Design: Alerts card (price rise <=60d, new recurring <=30d, back again <=30d; session-only dismiss), Cancel candidates card (reasons printed on screen; worth_it rule only when `worth_it` on), "All subscriptions" section with the same row (manager decision). Flag `sub_watch` off: nothing of the feature shown, 071 screen + All subscriptions remain. States: loaded, loading, empty, error, all dismissed, flag off. EN/AR, light/dark, 375/1280 by CSS.
Checked: node --check, node fake-DOM smoke render of all states and both languages. Needs human: browser click-through at 375px and 1280px, RTL, dark.
Approval: 2026-11-29 approved by delegation (owner waived review); owner has not seen the prototype.
