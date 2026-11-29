# Build icons.json from an extracted lucide-static tarball. Not used by the app.
# Usage: python3 -I build.py <extracted package dir> > icons.json
import json, re, sys
pkg = sys.argv[1]
nodes = json.load(open(f'{pkg}/icon-nodes.json'))
tags = json.load(open(f'{pkg}/tags.json'))
out = {k: {'n': [[e[0], e[1]] for e in v], 't': tags.get(k, [])}
       for k, v in sorted(nodes.items()) if re.fullmatch(r'[a-z0-9-]{1,48}', k)}
json.dump(out, sys.stdout, separators=(',', ':'), ensure_ascii=False)
