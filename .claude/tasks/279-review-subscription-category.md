# 279 — Review: stored subscription links (web + MCP)

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** done (approved after re-review)
- **Depends on:** 278
- **Can run in parallel with:** none

## Goal
Read-only review of the diffs from 275, 276, 277, 283, 284, 285 and 278 against the 271 design and CLAUDE.md code rules.

## Acceptance criteria
- [ ] One-component rule: `combobox`, `categoryChip`, `chipOf` and `txRow` are reused; category options are built once.
- [ ] One source of truth: no web code matches a link by amount or computes a transaction's category; the D1 subscription-level rule is in `subCategory` only.
- [ ] The web writes only `auto` or `manual`; MCP writes only `claude`; MCP validates input before any request; no auth or login change.
- [ ] EN/AR strings complete; no real data in tests.
- [ ] Findings are listed as critical / major / minor; if the review is clean, Result says "none".

## Out of scope
- Editing files.

## Result

Review 2026-12-02 (reviewer). No critical.
Findings and re-review:
- MAJOR D8 notice used row.shared: CLOSED. `linkCount` option (subscriptions.js linkCounts map per render); notice when !link && linkCount>=1, D7 hint at ===1; smoke test covers 0/1/2/null.
- MINOR linkedCharges limit/order: CLOSED. Ordered newest first; shortcut comment states the 1000 PostgREST cap limit.
- MINOR subscription_links select *: CLOSED. transaction-detail selects id,name,plan,logo_data,merchant_id.
- MINOR MCP link_id vs merchant: NO CHANGE (cross-merchant links intended; 029 moves hand links). TX_COLS columns wait on 282.
Residual (accepted): add-with-no-charge passes linkCount 0, so no D8 notice there (merchant unknown).
Confirmed OK: no amount matching left beyond D12 charge identification; no component forks; web sends auto/manual explicitly, MCP 'claude'; null subCategory shows "Uncategorised" per D1; EN/AR complete; MCP validates before requests.
