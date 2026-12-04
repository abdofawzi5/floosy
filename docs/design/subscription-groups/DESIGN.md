# Subscription groups (task 297)

**Status: awaiting owner approval.** Build task 298 does not start before an `**Approved:**` line is added here.

Prototype: `prototype.html` (one file, no network, fonts from `web/fonts/`). Bar at the top switches EN/AR (RTL) and light/dark. Use the real All / Needs a look filter and "Show them" button. Click a row for a toast. `?lang=ar&theme=dark&filter=look` opens a state directly. All names and amounts are made up.

Style, tokens, avatar tile, chips, rows, notice and filter are unchanged from the approved redesign and `docs/design/subscription-logos/DESIGN.md` (fixed brand, so `ui-ux-pro-max` was not needed). Sections of the list below are the only new thing.

## What the prototype shows
| Case | Example (made up) | Look |
|---|---|---|
| Single link, no app website | Lumen Notes, Pixel Studio | Plain row with its own avatar, exactly as today |
| Group of 2, 2 prices | Streamly: Family EGP 199 + Kids add-on EGP 99 | Header "Streamly", "2 links", total EGP 298.00 / month |
| Mixed currencies | CloudBox: USD 5.00 monthly + EGP 120.00 yearly | Total lines EGP 10.00 and USD 5.00, then "/ month". Never added. Yearly counted 1/12. Group name tie (1 each): shortest wins, "CloudBox" |
| Group with a stopped row | Fitly: Fitly Gym EGP 350 + Fitly Pool (stopped) | Total EGP 350.00 / month. Header line "2 links · 1 probably stopped, not counted". Stopped row keeps its "Probably stopped" chip |
| Needs a look with a group | Filter "Needs a look" | Fitly shows only Fitly Pool. Header line becomes "Showing 1 of 2 links". Streamly and CloudBox are hidden (no matching row). Lumen Notes hidden, Pixel Studio shown as a plain row |

Sort: groups and singles together by display name (CloudBox, Fitly Gym, Lumen Notes, Pixel Studio, Streamly).

## The group block
One block per group, inside the existing single list card, separated by the same hairline as rows.
1. **Header** (not clickable): `avatar` 40px (first non-empty link logo, else first letter of the group name), name as an `h3`, small muted line "N links" (plus "1 probably stopped, not counted" when it applies), and at the end the total: one `moneyNode` per currency (EGP first, then A to Z), with "/ month" under them.
2. **Link rows** under it, indented by half the avatar width with a 2px guide line on the start side (mirrors in RTL). Each row is the existing `line()` row: name, plan, cycle, renewal, chip, price, charges button, rename pencil. They have **no avatar** (the header carries it), so the name aligns under the group name and the rows stay narrow on a phone.
3. Always open. No expand or collapse (designer pick, as preferred).

Why no group tap target: links are never merged, so there is no group record to open. Every action stays on a link row.

Yearly total: not added (the page's "What you pay" card already shows monthly and yearly). Open to adding "yearly" in the header later; not proposed now to keep the header to one line on a phone.

## Open decision (default chosen, please confirm)
**What does the header total show while the filter hides rows?** Default in the prototype: the total stays the **whole group's** monthly cost, and the header line says "Showing 1 of 2 links" so the owner knows rows are hidden. Alternative: total of only the visible rows, which would show EGP 0 for a stopped-only view. Default chosen because it keeps the number identical to "What you pay".
A group with 2+ links whose filter leaves 1 row still shows its header (it does not collapse into a plain row).

## Components reused (no new copy of any control)
| Part | Component |
|---|---|
| List container | `card` (existing) |
| Group avatar and fallback | `avatar` (existing, `linkLogo` = first non-empty logo, no `merchantLogo`) |
| Link rows | `line()` in `subscriptions.js`, which builds `listRow` + `chargesButton` + pencil. One new option: `line(r, chip, { grouped: true })` sets `lead` to nothing (`listRow` already treats `lead` as optional, so no `listRow` change) |
| Prices and totals | `moneyNode`, `costs()` from `sub-summary-calc.js` |
| Chips | `chipOf` (existing) |
| Filter and notice | `segmented`, `notice` (existing, unchanged) |

**New (one):** a `groupBlock({ lead, title, meta, totals, label }, ...rows)` component in `web/ui.js` that renders the section, header and indented rows. It holds no data logic: the screen passes the avatar node, name, meta text, total nodes and the row nodes. Needed because no existing component draws a titled block of rows. The grouping rules (key, name, logo, totals) stay in the screen's calc file, not in the component.
New CSS: `.sgroup`, `.sg-h`, `.sg-rows` (existing tokens only).

## Keyboard and screen reader
- The group is `role="group"` named by its `h3` (aria-labelledby) and described by the "N links" line. A screen reader says "Streamly, group, 2 links" on entry.
- The header is not focusable, so Tab goes straight to link rows (row, charges, pencil), the same order as today. No new tab stops.
- Headings (`h3`) let a screen reader jump between apps.
- Header total has an `aria-label` with plain text ("298.00 EGP a month"; several currencies are comma separated) so it is read in one go.
- Row accessible names are unchanged ("Edit Streamly"). Two rows both named "Streamly" are told apart by the group context and their plan in the description line.
- Filter change: same toast as today ("Showing the 2 that need a look"), live region.
- Colour is never the only signal (stopped chip has an icon and text). Contrast and tap targets (44px) follow the approved tokens. RTL: guide line, indent and chevron-free layout all use logical properties; prices stay LTR and isolated.

## Edge cases
- Long names wrap (`overflow-wrap:anywhere`), amounts never wrap. Mixed Arabic and Latin names use `<bdi>`.
- Group name empty: falls back to the domain (rule from the request).
- Group where every row is stopped: total shows nothing but the "not counted" line; the header then says "N links · N probably stopped, not counted" and the total column is replaced by "Not counted" (build detail, same text key as the line).

**Approved:** 2026-12-04 by the owner. Design as in prototype.html; while a filter hides rows, the group header total stays the whole group's cost.
