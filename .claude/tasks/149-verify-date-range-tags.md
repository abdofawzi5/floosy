# 149 — Verify: date-range tags

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done (verdict PASS on code evidence; live DB run still open, see Result)
- **Depends on:** 148 (no open critical)
- **Can run in parallel with:** 150–159

## Goal
Check 125, 147 criteria live (a made-up range tags the right rows).

## Context (read only these)
- .claude/tasks/125, 147, 148
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
**Verdict: PASS** on code evidence. One open item: the live DB run (see 149-live below). No files changed except this task file.

Evidence per criterion:
- 147.1 since <= until: form `rangeError()` in `web/screens/tag-range-calc.js` (L7-12), alert `dErr` + `aria-invalid` and save blocked in `settings-tags.js` (submit handler). DB: `check (since <= until)` in migration 015 L31; live asserts `015 since > until refused` and `update to since > until refused` in `supabase/tests/live/013_015_check.sql` L809, L816. `dataChanged()` after save (settings-tags.js L128; event `floosy:data-changed` in ui.js L133). PASS.
- 147.2 flag gating: `dated = isOn('trip_tags')` (L80). Query only when `dated` (L142, `{data: []}` otherwise). Date fieldset `dates = dated && ...`, row range line `dated &&`, save skips dates when not `dated` (L66). Flag-off info note with Features link (L105). Network-tab confirmation still needs a browser. PASS on code.
- 147.3 conventions: own `{en, ar}` table `T` in settings-tags.js; `innerHTML|outerHTML|insertAdjacentHTML` grep: no hits in settings-tags.js, tag-range-calc.js, transaction-detail.js, ui.js; `style=`/`style:` grep: no hits in the two 147 files. `:focus-visible` global ring in style.css L28; `.drange` CSS under `/* ---- 147 ---- */` (style.css L687-696), `max-width:420px` stacks From/To. 375/1280 and RTL visual: human click-through. PASS on code, visual needs human.
- 147.4 made-up data: sample dates in tag-range-calc.js selfCheck and comments are 2026-11 made-up; fixtures are ZZTEST ids and 2000 dates. PASS.
- 147.5 task file and WORKLOG: this entry. PASS.
- 125.a deliverable: `docs/design/date-range-tags/` has DESIGN.md, prototype.html, drange.css, drange.js; DESIGN.md lists 375/1280, RTL, light/dark, empty/loading/err (URL params). Visual compare with the build: human. PASS on artifacts.
- 125.b date input keyboard/RTL, overlap, edit/delete states: designed (native date input, overlap notice, Clear dates, edit-impact notice). Built: native input, overlap notice, Clear dates. Not built: the edit-impact notice ("N tagged transactions fall outside these dates"), per 147 follow-up (1). Not a 147 criterion; known gap. PASS on design, gap noted.
- 125.c flag off: DESIGN.md "Flag off: trip_tags" names the flag and what hides. PASS.
- 125.d approval: Status and Result record approval by delegation 2026-11-29 (owner waived review). PASS per agent-rules.
- 125.e made-up data: PASS (as 147.4).

Checks run: `node -e "import('./web/screens/tag-range-calc.js').then(m => m.selfCheck())"` prints "tag-range-calc ok"; `node --check` OK on tag-range-calc.js, settings-tags.js, transaction-detail.js, ui.js. Review 148 fixes verified in code: ui.js L156-163 `tagChip(g, chipOpts?.(g))`; settings-tags.js L64 switches to edit mode after the tag insert.

149-live (open): the verifier has no DB access here (no psql, no execute_sql), so no row was tagged live. Fixture asserts for "made-up range tags the right rows" exist in `supabase/tests/live/013_015_check.sql` (L682-690 fixtures, L798-803 tag-range asserts, rolled back). The manager runs it as one execute_sql query, after 015 is live (it is, per task 119).

Needs human click-through (not failing): date keyboard entry and picker in RTL; 375 px and 1280 px visual vs prototype; flag-off Network tab (no tag_ranges request); save-error path; overlap notice text; focus ring.

Open items (not criteria): edit-impact notice not built (above); save-error message shows raw `error.message` (same pattern as existing code).
