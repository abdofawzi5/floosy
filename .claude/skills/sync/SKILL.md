---
name: sync
description: Sync new bank SMS to Supabase, then categorise what is new. Use when the user says "sync", "sync my SMS", "pull new transactions", or the Arabic "زامن". Runs the Mac sync, reports the result, then runs the categorise skill.
---

"sync" means: pull new SMS, then categorise. The sync itself never categorises.

## Steps
1. Run `python3 -I mac-sync/sync.py` from the repo root. Use `--full` only if the user says "full" or "resync everything".
2. Report the sync in a few lines: new SMS, transactions, accounts, new merchants, FX dates still unfilled. On an error (for example no Full Disk Access to `chat.db`, or a network or token error), show the shortest error line and stop. Do not categorise.
3. Follow the `categorise` skill (`.claude/skills/categorise/SKILL.md`) in full: `review_inbox`, propose the table, wait for a clear yes, write only the approved rows.
   - If `review_inbox` is empty, say "Nothing to categorise" and stop.

## Rules
- The categorise approval rule stays: no write to categories or rules without the user's explicit yes in this session. Saying "sync" is not a yes for category writes.
- Never quote SMS text, amounts or card numbers back to the user. Merchant display names and totals from the sync output are fine.
- Never commit `mac-sync/config.json`, `mac-sync/report.html` or `.sync_state.json`.
