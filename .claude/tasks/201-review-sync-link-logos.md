# 201 — Review: migration 022 and sync logo changes

- **Role:** reviewer
- **Complexity:** normal   → model: sonnet (security review (never below sonnet))
- **Status:** done
- **Depends on:** 200
- **Can run in parallel with:** 203

## Goal
Read-only security review of 200.

## Context (read only these)
- Diff of 200, .claude/tasks/200-*.md, migration 010 for comparison
- Graphify first: `graphify query "<question>"` before grepping or reading source; read raw files only for located lines.

## Acceptance criteria
- [ ] Findings by severity with file:line.
- [ ] Checks: token fail-closed, no SVG, size cap, no new data leaves the Mac, no grant on logo columns.
- [ ] Task file Status and Result updated; one WORKLOG entry appended with `>>` (never read the log).

## Out of scope
- Editing files.

## Result
<!-- Filled by the agent when done: what changed (files), how it was checked, anything left. -->

### Review (reviewer, 2026-12-01): Approved, no critical or major findings
Checked: 022_link_logos.sql against 010, 022_check.sql, mac-sync/sync.py diff, mac-sync/tests/test_link_logos.py, docs/ARCHITECTURE.md diff. check_embed.py: IDENTICAL. `python3 -I -m unittest discover mac-sync/tests`: 34 OK.
- Token fail-closed: both RPCs use 010's exact check (empty/null token, missing ingest_token row -> `is distinct from` null -> raise). OK.
- SECURITY DEFINER + `set search_path = ''`, every reference schema-qualified. Grants: revoke from public, authenticated; execute to anon only. OK.
- Exposure: link_logo_todo returns only (link_id, app_domain), capped at 100. set_link_logos writes only logo_data/logo_checked_at, guarded by id + unchanged domain. OK.
- Input validation: link_id must be a JSON number matching ^[0-9]{1,18}$ (bigint cast cannot raise); logo re-checked against the same regex/28,000 cap as the constraint (no SVG, no http). Array cap 100. OK.
- No grant on logo columns (021 column lists do not name them; live check asserts it). ingest() and 010 RPCs untouched (md5 fingerprint check). Only id + domain leave the Mac (test_only_domain_and_id_sent). OK.
- Open point (proconfig): `search_path=""` is the correct stored form (Postgres quotes the empty value), and 016_017_check.sql uses it.

Minor:
1. supabase/tests/live/022_check.sql:255 — `proconfig @> array['search_path=""']` passes even if extra settings exist. Fix: `proconfig = array['search_path=""']`, as 016_017_check.sql:467.
2. docs/ARCHITECTURE.md:60 — header still says "Added by migrations 004–020" while 021 and 022 entries are now listed. Fix: "004–022".
3. mac-sync/sync.py:265-266 — LOGO_KINDS is a positional 5-tuple read as kind[4] in fill_logos_safe. Acceptable for two kinds; a namedtuple would read better only if a third kind appears. No change needed.
