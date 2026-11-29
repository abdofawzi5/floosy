# Lucide icons (vendored)

- Source: npm `lucide-static@1.83.0` (https://www.npmjs.com/package/lucide-static), fetched with `npm pack lucide-static@1.83.0 --ignore-scripts` on 2026-11-29. No install scripts were run.
- Tarball sha256: `20633f31cfc397d1751fffad4c6a4122c7f9f6d52de049082224ba1fa4721f52` (sha1 `ea7e50ac47582f178b347e546037d5fa221eb6f7`).
- Licence: ISC, plus MIT notice for Feather-derived icons (see `LICENSE`).
- `icons.json`: `{ "<name>": { "n": [[element, attrs], ...], "t": [tags] } }`, names kebab-case, filtered by `^[a-z0-9-]{1,48}$`. Built from the package's `icon-nodes.json` and `tags.json`.
- Rebuild: extract the tarball to a fresh dir, then `python3 -I build.py <dir>/package > icons.json`.
- The app lazy-loads `icons.json` via `web/icon-lib.js`; it is never fetched unless a non-sprite icon is shown.
