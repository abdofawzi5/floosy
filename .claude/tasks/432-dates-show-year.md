# 432 — Dates show the year when it is not the current one

- **Role:** executor
- **Complexity:** simple   → model: haiku
- **Status:** done
- **Depends on:** none
- **Can run in parallel with:** none

## Goal
A yearly subscription paid on the same day in several years showed identical "18 Aug" rows in the charges dialog. Show the year when it differs from today's.

## Context (read only these)
- web/src/services/format.ts, web/src/features/subscriptions/SubChargesDialog.tsx

## Acceptance criteria
- [x] `dateWithYear(d, lang, today)` adds the year only when it differs from today's year (EN and AR tested)
- [x] SubChargesDialog row meta and accessible label use it; two-year test added
- [x] Other lists that can mix years reviewed
- [x] Tests pass: `npm --prefix web run test`

## Out of scope
- Month-grouped lists, single-week/month views, places already showing the year

## Result
Changed: format.ts (+dateWithYear), SubChargesDialog.tsx, review/ReviewRow.tsx, review/AskCategoryDialog.tsx (last-seen across merchants can span years), tests in format.test.ts and SubChargesDialog.test.tsx.
Left: merchants, accounts, tx detail, subRowText paid, reportView biggest list (already show year); check-in, heatmap, trend, overview/transactions "latest" headers (single week/month/now); subRowText next-renewal/decline (near-term, single date); CategoriesPanel since (single chip); dayLabel (already handles year).
Checked: typecheck, lint, test, build, e2e (see below).
