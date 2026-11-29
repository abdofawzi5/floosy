# 092 — Design: group similar merchants in Review

- **Role:** designer
- **Complexity:** normal   → model: sonnet
- **Status:** approved by delegation 2026-11-29 (owner waived review)
- **Depends on:** 063 (approved dropdown), 071 (approved display-name look in Review)
- **Can run in parallel with:** 082 (different design folder)

## Goal
Design how Review groups uncategorised merchants with alike names under one collapsible title with a count, assigns a category to the whole group, and optionally saves one rule for the shared pattern. **The user approves before 093 and 094 start.**

## Context (read only these)
- web/screens/review.js (cards, bulk bar, make-rule flow)
- supabase/migrations/001_schema.sql ~L79 (`rule_category`: case-insensitive "contains", or `re:` regex)
- docs/design/dashboard/, approved 063 and 071 designs

## Proposal to confirm or change (planner's default)
- Client only, no migration: groups are computed in the browser from `v_review` rows.
- Key: raw merchant id, upper-cased; strip a known processor prefix (e.g. `PAYPAL *`, `SQ *`, `SP *`, `GOOGLE *`), digits, punctuation, then the first word of 3+ letters. Trailing ids and city names fall away because only the leading brand word is kept.
- A group needs 2+ merchants; singles render as today.
- Group title: the shared word, count ("4 merchants · 9 charges"), total; collapsed by default; expand shows the existing cards.
- Group "Assign" = existing bulk assign over all merchants in the group. Checkbox "Also make a rule: merchant contains <word>" (on by default, editable), saved with the existing rule insert, only if the pattern matches every merchant in the group.

## Acceptance criteria
- [ ] `docs/design/review-groups/DESIGN.md`: grouping rule with made-up examples (which group, which not), title content, collapse behaviour, group assign, optional rule (default, editing, validation: must match every member), how select-all/bulk interact with groups, empty and error states, EN + AR strings.
- [ ] Clickable prototype in the same folder: collapsed, expanded, assign group, rule on/off, single merchants. EN/AR + RTL, light/dark, 375 and 1280.
- [ ] Decision recorded: client-only (or why a DB change is needed).
- [ ] Uses existing components (combobox, existing card, disclosure pattern if one exists); missing options named.
- [ ] Only made-up merchant names.
- [ ] Open questions listed at the top; Status set to "awaiting user approval".

## Out of scope
- Code.

## Result
Done. `docs/design/review-groups/` has DESIGN.md, prototype.html, groups.js, groups.css. Decision: client only, no migration (reuses `merchants` update and `rules` insert). Grouping rule checked with node on made-up ids. Prototype covers collapsed/expanded, group assign, rule on/off with live match status, validation (must match every member), outside-match notice, partial save failure, singles, bulk and select-all, loading/empty/error, EN/AR, light/dark. Open questions are at the top of DESIGN.md (defaults apply). Needs a human click-through: no browser was available, so only `node --check` and the grouping function were run.

- 2026-11-29 manager: approval recorded by the manager. The owner said on 2026-11-29 (relayed in the manager brief): "continue until you finish everything, don't wait for my approval or review". Open-question defaults in DESIGN.md stand; owner may revisit.
