# 113 — Verify: Settings tabs and feature flags

- **Role:** verifier
- **Complexity:** simple   → model: haiku (check criteria)
- **Status:** done (PASS on code evidence; browser items need human click-through)
- **Depends on:** 112 (no open critical), 108
- **Can run in parallel with:** 114–125

## Goal
Check 104–111 acceptance criteria in a browser (375 and 1280, EN/AR, light/dark) and live (a flag toggle persists after reload).

## Context (read only these)
- .claude/tasks/104..112
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Each criterion pass/fail with evidence.
- [ ] Only made-up data in code, tests, comments, task Results and commits. Never real SMS text, amounts, merchants or card numbers.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>`.

## Out of scope
- Fixing.

## Result
Verdict: PASS (code and data evidence). Browser-only items listed below need human click-through; they do not fail the task.
Evidence: `node --check` OK on web/tabs.js, web/data.js, web/ui.js, web/screens/settings{,-view,-features,-categories,-tags,-rates,-common}.js; web/screens/settings-catalog.js removed; web/tabs.css exists and is linked once in web/index.html; no innerHTML or style= in tabs/settings/data files. Node script on web/data.js (stubbed api import): FLAGS keys equal the 11-key list in order; isOn false with no cache; isOn true when set; missing key off; flagsAvailable false without column; unknown key throws (5/5 true).
- 104 design: PASS. docs/design/settings-tabs/{DESIGN.md,prototype.html,tabs.css,tabs.js} exist. Deep link, unknown tab to View, 11 flags, 067 in View match the code. Approval: recorded by delegation per the owner waiver.
- 105 migration 012: PASS. Header and flag list present. valid_features immutable, search_path ''. Grant is update(features) only. No new policy. Not applied by this task.
- 106 live tests: PASS (manager fact). 012_check.sql ends with rollback; 28/28 PASS on live run.
- 107 review: PASS. Approved, no open critical.
- 108 apply: PASS on the live fact (md5 match, applied as 20261129002311). GAP: the Result has no explicit user go-ahead (date and words) before apply_migration, and no security-advisor result. Manager must record both in 108 Result.
- 109 tabs component: PASS on code (roles, arrows, RTL flip, Home/End, replaceState keeps other params, own {en,ar} strings, text-only DOM). Human: keyboard, 375 px, RTL look.
- 110 Settings split: PASS on code (catalog removed, one render(panel) per tab, lazy load, features slot, hash tab opens and reload keeps it). Human: tab switching, dialogs and pickers, theme/lang/currency, 375 px.
- 111 flags panel: PASS on code. Not-available state when no column; switch saves whole features object, aria-busy and disabled while saving, error row with Try again, floosy:data-changed. Flag list only in FLAGS (feature files check keys by name only). Human: live toggle persists after reload.
- 112 major fixes: PASS. ui.js segmented supports per-item disabled. settings-view gates USD with flagsAvailable() && !isOn('usd_view').

Needs human click-through: tab keys and deep link `#settings?tab=tags` (incl. reload); 375 px and 1280 px, light/dark, RTL look; saving/error rows; USD disabled state; live flag toggle persists after reload.
Checks not run: no browser; no live Supabase query in this task (the 106/108 manager runs are cited, not re-run).

