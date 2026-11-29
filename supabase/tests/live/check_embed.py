"""Proves each embedded migration in a live check file is byte-identical to supabase/migrations.
Usage: python3 -I supabase/tests/live/check_embed.py 016_017_check.sql 016_statement_source.sql 017_cash_shortcut.sql"""
import re, sys, pathlib
here = pathlib.Path(__file__).resolve().parent
text = (here / sys.argv[1]).read_text()
ok = True
for mig in sys.argv[2:]:
    tag = 'sql' + mig[:3]
    m = re.search(r'execute \$%s\$\n(.*?)\$%s\$;' % (tag, tag), text, re.S)
    same = bool(m) and m.group(1) == (here.parent.parent / 'migrations' / mig).read_text()
    print(mig, 'IDENTICAL' if same else 'DIFFERENT'); ok &= same
sys.exit(0 if ok else 1)
