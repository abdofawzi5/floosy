#!/usr/bin/env python3
"""Owner sign-in for the Floosy MCP server. Supabase emails a sign-in link (and a 6-digit code if the template has
one). Paste either here: the code, or the link copied with "Copy link address" and NOT clicked. The script takes the
single-use token from the link and verifies it with POST /auth/v1/verify on the configured project; nothing in the
link is fetched or followed. The session is saved to mcp-server/session.json (mode 600). Tokens are never printed.

Usage: python3 -I mcp-server/login.py [owner@example.com]
"""
import os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # -I drops the script folder from sys.path
from supa import SupaError, config, http, save_session, SESSION  # noqa: E402

HOW_TO = """Nothing pasted. In the sign-in email, right-click the link and choose "Copy link address".
Do not click the link (it can only be used once). Then run login.py again and paste it."""
LINK_TYPES = {'magiclink', 'signup'}  # what GoTrue puts in the emailed /auth/v1/verify link
TOKEN_HASH = re.compile(r'[0-9a-f]{56}')  # GoTrue token hash: hex sha224


def verify_body(answer, email):
    """The POST /auth/v1/verify body for a 6-digit code or a pasted sign-in link. Raises ValueError (no secrets in it)."""
    if re.fullmatch(r'[0-9]{6}', answer):
        return {'type': 'email', 'email': email, 'token': answer}
    try:
        u = urllib.parse.urlsplit(answer)
        q = urllib.parse.parse_qs(u.query)
        host, port = u.hostname, u.port
    except ValueError:
        raise ValueError('That is neither a 6-digit code nor a sign-in link.') from None
    if u.scheme != 'https' or host != urllib.parse.urlsplit(config()[0]).hostname or port is not None \
            or '@' in u.netloc or u.fragment:  # userinfo can hide the real host; real links have no fragment
        raise ValueError('That link is not from this Supabase project. Nothing was sent.')
    if u.path != '/auth/v1/verify':
        raise ValueError('That link is not a Supabase sign-in link. Nothing was sent.')
    kind, token = q.get('type', ['']), q.get('token', [''])
    if len(kind) != 1 or kind[0] not in LINK_TYPES:
        raise ValueError('That link is not a sign-in link (wrong type). Nothing was sent.')
    if len(token) != 1 or not TOKEN_HASH.fullmatch(token[0]):
        raise ValueError('That link has no valid sign-in token. Nothing was sent.')
    # GET /verify links carry the token hash in `token`; POST takes it as token_hash. redirect_to is ignored.
    return {'type': kind[0], 'token_hash': token[0]}


def main():
    email = (sys.argv[1] if len(sys.argv) > 1 else input('Owner email: ')).strip()
    if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email):
        sys.exit('That does not look like an email address.')
    # create_user false: only the existing owner account can sign in, the same as the web app.
    http('POST', '/auth/v1/otp', {'email': email, 'create_user': False})
    print('A sign-in email is on its way.')
    answer = input('Paste the 6-digit code, or the link address (copied, not clicked): ').strip()
    if not answer:
        sys.exit(HOW_TO)
    try:
        body = verify_body(answer, email)
    except ValueError as e:
        sys.exit(f'{e} Run login.py again for a new email.')
    save_session(http('POST', '/auth/v1/verify', body))
    print(f'Signed in. Session saved to {SESSION} (mode 600).')


if __name__ == '__main__':
    try:
        main()
    except SupaError as e:
        sys.exit(str(e))
    except (KeyboardInterrupt, EOFError):
        sys.exit('\nCancelled.')
