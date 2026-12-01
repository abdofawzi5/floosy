# 207 — Skill: ui-ux-standards (concrete standards + review checklist)

- **Role:** executor
- **Complexity:** normal   → model: sonnet (docs with research)
- **Status:** done
- **Depends on:** 190
- **Can run in parallel with:** 191–206 (only .claude/skills/)

## Goal
Create `.claude/skills/ui-ux-standards/SKILL.md` (plus `checklist.md` if long): the concrete standards every UI task in this repo follows. `ui-ux-first` stays the process; this is the content.

## Context (read only these)
- .claude/skills/ui-ux-first/SKILL.md (process, do not duplicate), web/tokens.css, web/style.css, docs/design/brand/, docs/design/dashboard/DESIGN.md
- ui-ux-pro-max plugin (use it for style catalogue research)

## Acceptance criteria
- [x] Sections: Nielsen 10 heuristics (one line each, applied to Floosy); WCAG 2.2 AA must-haves (contrast 4.5:1/3:1, target size 24px min, focus visible/not obscured, reflow, RTL, reduced motion); Material 3 and Apple HIG points that apply to a web finance dashboard; finance-app patterns (amount formatting, sign/colour never alone, currency, empty/loading/error states, trust cues); calm visual style rules; spacing and type scale tied to `web/tokens.css` names; data-dense dashboard rules (hierarchy, progressive disclosure, charts).
- [x] Short catalogue of 5–8 UI styles (e.g. calm minimal, soft neumorphic-lite, editorial, data-dense pro) each with when-to-use and risks, and which fits Floosy.
- [x] Review checklist (checkable items, grouped) usable by reviewer and verifier.
- [x] Each claim cites its source by name (WCAG SC number, heuristic name, guideline); no invented numbers.
- [x] Frontmatter `name` and `description` so it triggers on UI work; under ~300 lines.
- [x] Result notes for the owner: whether to list the skill in CLAUDE.md "Tools installed" (agents do not edit CLAUDE.md).
- [x] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Changing ui-ux-first, CLAUDE.md, or code.

## Result
- Created `.claude/skills/ui-ux-standards/SKILL.md` (144 lines, single file, no checklist.md needed). Sections: Nielsen 10, WCAG 2.2 AA, RTL/Arabic, M3 + HIG, finance patterns, calm style, type/spacing scale from `web/tokens.css`, dense-dashboard rules, 8-style catalogue (Floosy = calm minimal), grouped review checklist.
- Checked: token names verified against `web/tokens.css`/`style.css` (44px button, 1.7 Arabic line-height, focus ring). Sources cited by name and WCAG SC number.
- Caveat: no web fetch used; written from knowledge of the published guidelines. Skill says to re-check numbers against source before external quoting. ui-ux-pro-max not run (brand already fixes the style).
- Owner note: add `ui-ux-standards` to CLAUDE.md "Skills" under "Tools installed" (agents do not edit CLAUDE.md); optionally have `ui-ux-first` step 3 point to it.

- Fix round (after verify 208): labelled unsourced numbers as house rules; dropped the 25-30% claim; named the two style exceptions (style.css:188, :469); chart time axis rule set to flip in RTL. Research: WebSearch/WebFetch/ToolSearch were not available to this agent, so no URLs were fetched; sources are cited by name and SC number from knowledge. Owner/another agent with web access can add URLs.

- Research pass (2026-12-01, web access): SKILL.md now has inline URLs (30 unique) and is 159 lines; "written without web research" note removed. Confirmed against official pages: all WCAG SC numbers and levels used, 2.5.8 (24px + circle exception), 3.3.8, 4.1.3, 3.1.1/3.1.2, NN heuristic names, window size classes (Android doc mapping to M3). Corrected: SC 3.3.8 (code fields must allow paste/autofill, not "paste is fine"); heuristic 3 and 9 names; status roles (added role=log); large text defined as 18pt/14pt bold; SC 1.4.8 is AAA. Relabelled as house rules (could not confirm): RTL chart time-axis (Material and Wikimedia sources conflict), dialog pattern, colour roles, dark mode, elevation, 150-250ms motion (NN/g: 100ms feedback, 200-300ms larger). Dropped: HIG "clarity, deference, depth", HIG dark-mode and Dynamic Type attributions, M3 bidirectionality attribution, M3 "dialogs" attribution. Added section 8b "Further practices" (13 sourced bullets, mostly NN/g and W3C). Limits: Apple HIG and m3.material.io pages are script-rendered; only HIG 44pt, HIG tab-bar and M3 nav-bar/48dp were confirmed through search snippets. No NN/g or platform page on finance-app UX found; stated in the skill. Re-verify via 208.

- Fix round 3 (after second verify-208 FAIL; **escalated sonnet -> opus** per CLAUDE.md "escalate on failure"): dropped "90%" (now "most of the screen"). Added a scope line at the top of sections 3, 5, 6, 8, 9 (sec 5: finance patterns are house rules, no authoritative source found) and a sources-note sentence: any claim with no URL, SC number or NN heuristic name is a house rule. Labelled as house rule: Arabic no letter-spacing (points to `web/style.css` rule), 16px inputs (iOS Safari zoom), 45-75 chars line length, 8px target gap (M3 8dp figure unconfirmed, attribution removed), 1080px max width, 44px minimum in sec 4, spacing usage map, 44px table rows, <=~7 items in checklist. Replaced checklist "~30% longer text" (unsourced number, earlier dropped elsewhere) with "longest translated strings still fit (house rule)". Type weights reconciled into one rule in sec 7 (400 and 600, plus 500 for caption; max 2 weights per card); sec 6 now points to it. Checked: whole file re-scanned for numbers; 164 lines; no URL changed. Re-verify via 208.
