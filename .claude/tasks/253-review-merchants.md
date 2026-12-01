# 253 — Review: Merchants tab web diff

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet
- **Status:** done (no critical; 2 major, 5 minor; routed below)
- **Depends on:** 252
- **Can run in parallel with:** none

## Goal
Read-only review of the web changes from 249, 250, 251 and 252.

## Context (read only these)
- `git diff` of `web/` since 248's approval
- `docs/design/merchants/DESIGN.md`, `CLAUDE.md` → Code rules, the `code-quality` skill

## Acceptance criteria
- [ ] Checks "one component per UI element": no forked dropdown, dialog, chip or picker; new abilities are options on the shared component.
- [ ] Checks that:
  - the hash param is not built into a filter string;
  - the merge is a single RPC call;
  - no real data appears in tests;
  - EN/AR strings are complete;
  - the accessibility targets and labels are in place.
- [ ] Findings are rated critical / major / minor, and each is routed to its task (249 / 250 / 251).
- [ ] Status and Result are updated. One WORKLOG entry is appended with `>>`.

## Out of scope
- Editing code.

## Result

Review 2026-12-01 (sonnet). node --test web/tests: 241 pass. No critical.
Major: (250) merchants.js categoryPick calls dataChanged(), so route() re-renders the whole screen: skeleton flash, scroll reset, focus lost from the combobox, and v_merchants with all logo_data is refetched on every category pick. Fix: update m.category_id in memory and skip dataChanged (or redraw rows only). (251) merchant-merge.js:~70 after merge focus is NOT sent to #main (app.js route() only focuses when the route name changes); it falls to body. Fix: focus the page heading (tabindex=-1) after dialog close.
Minor: (250) style.css .mrow-acts .cb-label{display:none} + width: screen CSS restyles the shared combobox instead of the designed chip option; not a fork, so not a rule break, but deviates from design: add a `chip` option to combobox.js. (251) names in c_title/c_move/c_del/toast are plain strings; wrap the interpolated name in U+2068/U+2069 (or bdi nodes). (249) transactions.js m_sum EN says "1 transactions", AR uses fixed plural; use the plural helper. (250) logo payload: acceptable for a single-owner app (<=28 KB per logo, most null), becomes a problem only with hundreds of logos; note the limit in a comment. (250) selecting all-subscription_links with no filter for dropped count: fine now.
Checks OK: sort whitelisted, q capped 100, merchant capped 200 and passed to .eq() (never string-built; URLSearchParams / encodeURIComponent); names rendered through text/bdi; one merge_merchants rpc, double click guarded; EN/AR strings paired; 44px targets and aria-labels present; tests use made-up data.

