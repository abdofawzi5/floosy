---
name: statement-import
description: Import a bank statement (PDF or CSV) into Floosy using the MCP tools. Use when the user says "import my statement", "add the statement in imports", "reconcile my statement", or the Arabic "استورد كشف الحساب". Never automatic.
---

The statement is private bank data. The user asks, you read it locally, the user approves, then you write.

## Steps
1. The user puts the PDF or CSV in `imports/` (git-ignored). Ask which file and which account (`list_accounts`, e.g. `CIB:0000`). Never look in `imports/` unprompted.
2. Read the file locally. Extract one row per line: `date` (YYYY-MM-DD), `amount` (positive number), `currency` (3 letters), `kind`, `ref`, optional `description` (max 200 chars).
   - `kind` is one of `charge`, `refund`, `atm`, `xfer_out`, `xfer_in`, `salary`, `card_payment`.
   - `ref` is the statement reference. If a line has none, use a short hash of date, amount and description plus the line number in the file (two identical lines on one day must not share a ref, or the whole import is rejected). It must be unique per bank, letters, digits `. _ -` only, max 64.
   - Refs are unique per bank, not per account: the same ref on two accounts of one bank counts as a duplicate and is skipped.
   - Max 200 rows per call. Split longer statements into several calls.
3. Call `match_statement_rows` with `account_id` and the rows (`date`, `amount`, `currency` only). It reads only. Each row comes back as matched, new or ambiguous (same amount and currency within 3 days).
4. Show only the new rows, and the ambiguous ones marked as such, in one table. Give counts for matched rows but do not list them.

| # | Date | Amount | Description | Status |
|---|---|---|---|---|
| 1 | 2026-01-05 | 120.00 EGP | Cafe Nile | new |
| 2 | 2026-01-07 | 45.50 EGP | Mart A | ambiguous (2 candidates) |

5. Ask: "Import these? Say yes for all, or the row numbers." Wait for a clear yes in this session. Ambiguous rows are never imported unless the user says so by row number.
6. Call `import_statement_rows` with only the approved rows. The server sets source, bank, `statement_ref` and the batch id.
7. Report counts: matched, new, imported, skipped duplicates. Give the batch id. Importing the same file again is a no-op.

## Undo
A mistaken import is undone as a whole batch with `undo_statement_import(batch)`. Single statement rows cannot be deleted one by one. Ask first, show the batch id and row count, wait for a yes.

## Rules
- Never commit a statement. Never copy it outside `imports/`.
- Never paste statement content into docs, tests, commits, logs or task files. Use made-up samples only.
- Delete nothing, including files in `imports/`, without asking.
- Write nothing before the user approves the table.
- If a tool says `statement_ref` or `statement_batch` is unknown, migration 016 is not applied. Stop and tell the user.
