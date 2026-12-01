# Live checks per migration batch
One compact file per not-yet-live migration batch, small enough to send as ONE `execute_sql` query.
Each embeds its migrations verbatim (skipped when already live), runs in one transaction and
ends with a deliberate `RLS_CHECK REPORT: N of N PASS, 0 FAIL` error, so nothing is saved.
Current: `009_010_check.sql` (needs 003..008 live). Also `013_015_check.sql` (needs 003..010 live; embeds 011..015 in order, skipped when live). Also `020_check.sql` (needs 001..019 live; embeds 020, ends with RAISE NOTICE on success, first failure raises `020 FAIL: <name>`). Also `021_check.sql` (needs 001..020 live; embeds 021, a clean run ends with the deliberate error `021 PASS: N assertions, 0 FAIL`, first failure raises `021 FAIL: <name>`). Also `022_check.sql` (needs 001..021 live; embeds 022, skipped when live; same PASS/FAIL style as 021; verify the embed with `python3 -I supabase/tests/live/check_embed.py 022_check.sql 022_link_logos.sql`). Delete a file once its batch is live and covered below.
The big `../rls_check.sql` and `../views_check.sql` stay the full regression suite.
