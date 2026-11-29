#!/usr/bin/env python3
"""Owner sign-in for the Floosy MCP server: Supabase emails a 6-digit code, you type it here, and the session
is saved to mcp-server/session.json (mode 600). No password, no magic-link redirect. Tokens are never printed.

Usage: python3 -I mcp-server/login.py [owner@example.com]
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # -I drops the script folder from sys.path
from supa import SupaError, http, save_session, SESSION  # noqa: E402

TEMPLATE_STEP = """The email has no 6-digit code, so the template needs one manual change (once):
  Supabase dashboard > Authentication > Emails > Templates > Magic Link
  Add {{ .Token }} to the message body (keep the link if you like), save, then run login.py again."""


def main():
    email = (sys.argv[1] if len(sys.argv) > 1 else input('Owner email: ')).strip()
    if not re.fullmatch(r'[^@\s]+@[^@\s]+\.[^@\s]+', email):
        sys.exit('That does not look like an email address.')
    # create_user false: only the existing owner account can sign in, the same as the web app.
    http('POST', '/auth/v1/otp', {'email': email, 'create_user': False})
    print('A sign-in email is on its way.')
    code = input('Type the 6-digit code from the email (press Enter if it has only a link): ').strip()
    if not code:
        sys.exit(TEMPLATE_STEP)
    if not re.fullmatch(r'\d{6}', code):
        sys.exit('The code must be 6 digits. Run login.py again for a new one.')
    save_session(http('POST', '/auth/v1/verify', {'type': 'email', 'email': email, 'token': code}))
    print(f'Signed in. Session saved to {SESSION} (mode 600).')


if __name__ == '__main__':
    try:
        main()
    except SupaError as e:
        sys.exit(str(e))
    except (KeyboardInterrupt, EOFError):
        sys.exit('\nCancelled.')
