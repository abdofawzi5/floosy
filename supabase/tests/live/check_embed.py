"""Check that the SQL embedded in a live check file equals its migration, byte for byte.
Usage: python3 -I supabase/tests/live/check_embed.py 019_check.sql sql19 ../../migrations/019_rules_update.sql"""
import sys, pathlib
check, tag, mig = sys.argv[1:4]
here = pathlib.Path(__file__).parent
body = (here / check).read_text().split(f"${tag}$")
embedded = body[1].strip("\n") if len(body) >= 3 else None
want = (here / mig).read_text().strip("\n")
print("IDENTICAL" if embedded == want else "DIFFERENT")
sys.exit(embedded != want)
