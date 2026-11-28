-- Only the Mac sync (anon key + secret token) may call the ingest functions; signed-in users may not.
-- Internal helpers are not part of the public API.
revoke execute on function ingest(jsonb) from authenticated;
revoke execute on function merchant_categories(text) from authenticated;
revoke execute on function reapply_rules() from anon, authenticated, public;
revoke execute on function rule_category(text) from anon, authenticated, public;
