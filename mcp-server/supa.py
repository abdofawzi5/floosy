#!/usr/bin/env python3
"""Small Supabase REST client that acts as the signed-in owner, so RLS applies exactly as in the web app.

Uses only the publishable key plus the owner's access token from session.json (written by login.py).
Never the service-role key, never the sync token. Tokens are never printed or logged.
"""
import json, os, re, sys, tempfile, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
SESSION = HERE / 'session.json'
CONFIG = HERE / 'config.json'
WEB_CONFIG = HERE.parent / 'web' / 'src' / 'config.ts'
SKEW = 60  # refresh this many seconds before the access token expires


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):  # never re-send Authorization to another URL
        raise SupaError('Supabase sent a redirect; refusing to follow it')


_opener = urllib.request.build_opener(_NoRedirect)


class SupaError(Exception):
    def __init__(self, msg, status=0):
        super().__init__(msg)
        self.status = status


def config():
    """(url, publishable key) from mcp-server/config.json, else web/src/config.ts. Both hold public values only."""
    if CONFIG.exists():
        c = json.loads(CONFIG.read_text())
        url, key = c.get('supabase_url'), c.get('publishable_key')
    else:
        js = WEB_CONFIG.read_text() if WEB_CONFIG.exists() else ''
        m = lambda name: (re.search(rf"{name}\s*=\s*['\"]([^'\"]+)['\"]", js) or [None, None])[1]
        url, key = m('SUPABASE_URL'), m('SUPABASE_KEY')
    if not url or not key:
        raise SupaError('No Supabase URL/publishable key: add mcp-server/config.json or web/src/config.ts')
    if not url.startswith('https://'):
        raise SupaError('Supabase URL must be https')
    return url.rstrip('/'), key


def http(method, path, body=None, token=None, params=None, headers=None):
    """One HTTP call. Returns parsed JSON (or None for an empty reply). Raises SupaError with Supabase's message."""
    url, key = config()
    full = f'{url}{path}' + (f'?{urllib.parse.urlencode(params)}' if params else '')
    h = {'apikey': key, 'Content-Type': 'application/json', **(headers or {})}
    if token:
        h['Authorization'] = f'Bearer {token}'
    data = None if body is None else json.dumps(body, ensure_ascii=False).encode()
    req = urllib.request.Request(full, data=data, method=method, headers=h)
    try:
        with _opener.open(req, timeout=60) as r:
            raw = r.read().decode()
    except urllib.error.HTTPError as e:
        raise SupaError(f'Supabase refused {method} {path}: {e.code} {message(e.read().decode(errors="replace"))}', e.code) from None
    except OSError as e:
        raise SupaError(f'Supabase unreachable ({method} {path}): {e}') from None
    return json.loads(raw) if raw.strip() else None


def message(raw):
    """Supabase's error text from a reply body, short. Error replies carry no tokens."""
    try:
        j = json.loads(raw)
        if isinstance(j, dict):
            raw = j.get('msg') or j.get('message') or j.get('error_description') or j.get('error') or raw
    except ValueError:
        pass
    return str(raw)[:300]


def load_session():
    try:
        s = json.loads(SESSION.read_text())
    except FileNotFoundError:
        raise SupaError('Not signed in: run python3 -I mcp-server/login.py') from None
    except ValueError:
        raise SupaError('mcp-server/session.json is broken: run python3 -I mcp-server/login.py again') from None
    if not s.get('refresh_token'):
        raise SupaError('No refresh token in session.json: run python3 -I mcp-server/login.py again')
    return s


def save_session(reply):
    """Store the tokens from an auth reply atomically with mode 600. Called after every refresh, so a rotated
    refresh token is never lost."""
    if not reply or not reply.get('access_token') or not reply.get('refresh_token'):
        raise SupaError('Supabase returned no session')
    s = {'access_token': reply['access_token'], 'refresh_token': reply['refresh_token'],
         'expires_at': int(reply.get('expires_at') or time.time() + int(reply.get('expires_in') or 3600))}
    fd, tmp = tempfile.mkstemp(dir=HERE, prefix='.session-', suffix='.tmp')  # mkstemp creates it 600
    try:
        with os.fdopen(fd, 'w') as f:
            json.dump(s, f)
            f.flush()
            os.fsync(f.fileno())
        os.chmod(tmp, 0o600)
        os.replace(tmp, SESSION)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise
    return s


def refresh(s):
    # shortcut: two processes refreshing at once rely on Supabase's refresh-token reuse window; add a file lock if that bites.
    return save_session(http('POST', '/auth/v1/token', {'refresh_token': s['refresh_token']},
                             params={'grant_type': 'refresh_token'}))


def request(method, path, params=None, json_body=None, prefer=None):
    """PostgREST call as the owner. `path` is under /rest/v1/, e.g. 'transactions' or 'rpc/some_fn'.
    Refreshes when the token is expired or a call returns 401, then retries once."""
    s = load_session()
    if s.get('expires_at', 0) - SKEW <= time.time():
        s = refresh(s)
    prefer = {'Prefer': prefer or 'return=representation'} if method in ('POST', 'PATCH', 'DELETE') else None
    call = lambda token: http(method, f'/rest/v1/{path.lstrip("/")}', json_body, token, params, prefer)
    try:
        return call(s['access_token'])
    except SupaError as e:
        if e.status != 401:
            raise
    return call(refresh(s)['access_token'])


def get(path, params=None):
    return request('GET', path, params)


def post(path, json_body=None, params=None, prefer=None):
    return request('POST', path, params, json_body, prefer)


def patch(path, json_body, params=None):
    return request('PATCH', path, params, json_body)


def delete(path, params=None):
    return request('DELETE', path, params)


if __name__ == '__main__':
    # Quick check that the session works: `python3 -I mcp-server/supa.py [table]`. Prints only a row count.
    try:
        rows = get(sys.argv[1] if len(sys.argv) > 1 else 'transactions', {'select': '*', 'limit': '1'})
        print(f'OK, signed in. Rows visible: {len(rows or [])}')
    except SupaError as e:
        sys.exit(str(e))
