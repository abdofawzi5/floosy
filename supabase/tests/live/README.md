# Live checks per migration batch
One compact file per not-yet-live migration batch, small enough to send as ONE `execute_sql` query.
Each embeds its migrations verbatim (skipped when already live), runs in one transaction and
ends with a deliberate `RLS_CHECK REPORT: N of N PASS, 0 FAIL` error, so nothing is saved.
Current: `009_010_check.sql` (needs 003..008 live). Also `013_015_check.sql` (needs 003..010 live; embeds 011..015 in order, skipped when live). Also `020_check.sql` (needs 001..019 live; embeds 020, ends with RAISE NOTICE on success, first failure raises `020 FAIL: <name>`). Delete a file once its batch is live and covered below.
The big `../rls_check.sql` and `../views_check.sql` stay the full regression suite.
