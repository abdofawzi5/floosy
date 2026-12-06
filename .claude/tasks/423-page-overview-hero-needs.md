# 423 — Overview hero, "Needs a look", "More detail", empty-state add button, Switch-to-EGP

- **Role:** executor
- **Complexity:** normal   → model: sonnet (see CLAUDE.md → Model routing)
- **Status:** todo
- **Depends on:** 381 (all edit `web/src/pages/overview/index.tsx`)
- **Can run in parallel with:** screens other than overview

## Goal
Port the overview parts task 378 found unowned, so the React overview drops nothing the old one shows.

## Context (read only these)
- `.claude/tasks/_react-migration-rules.md`
- Old: `web/screens/overview.js` (hero: spent, change chip, left-after-spending meter, pace, forecast breakdown; "Needs a look" rows; "More detail" panels; Add-transaction button on the empty state; "Switch to EGP" on the missing-rate notice)
- New: `web/src/pages/overview/index.tsx`, `web/src/features/overview/`, `web/src/services/overview*.ts`, `web/src/i18n/overview.ts`
- 378 Result (what exists)

## Acceptance criteria
- [ ] Hero card shows spent, change chip, left-after-spending `Meter`, pace and forecast breakdown, from services (no logic in components).
- [ ] "Needs a look" rows and "More detail" panels (`Disclosure`) show the same data as the old screen.
- [ ] Empty state has the Add-transaction button opening the same add flow the transactions screen uses (reuse it; if not built yet, note it).
- [ ] "Switch to EGP" button on the missing-rate notice saves the setting through a mutation that invalidates only the keys it affects; the Settings link stand-in is removed.
- [ ] All strings in `web/src/i18n/overview.ts` (EN+AR). Smoke e2e covers the hero.
- [ ] Pass: typecheck, lint, test, build, e2e.
- [ ] Task Status/Result updated; one WORKLOG entry.

## Result

## Note from 379 (manager)
- Pass the steady forecast (needs subscription renewals) into `paceView` in `overviewTrendView.ts`; do not rebuild the 6-month and share panels, they are cards in the charts slot now.
