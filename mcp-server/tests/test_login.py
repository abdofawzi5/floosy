"""login.py: 6-digit code or pasted sign-in link. Made-up tokens; http and save_session are mocked (no network).
Run: python3 -I -m unittest discover -s mcp-server/tests"""
import io, sys, unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import login

URL = 'https://abcdefgh.supabase.co'
HASH = 'ab' * 28  # 56 hex chars, made up
LINK = f'{URL}/auth/v1/verify?token={HASH}&type=magiclink&redirect_to=https://evil.example/'


class Login(unittest.TestCase):
    def setUp(self):
        p = mock.patch.object(login, 'config', return_value=(URL, 'pk'))
        p.start()
        self.addCleanup(p.stop)

    def run_main(self, answer):
        with mock.patch.object(login, 'http', return_value={'access_token': 'x'}) as http, \
             mock.patch.object(login, 'save_session') as save, \
             mock.patch('builtins.input', return_value=answer), \
             mock.patch.object(sys, 'argv', ['login.py', 'owner@example.com']), \
             redirect_stdout(io.StringIO()) as out:
            try:
                login.main()
                err = ''
            except SystemExit as e:
                err = str(e.code)
        return http, save, err + out.getvalue()

    def test_valid_link(self):
        http, save, text = self.run_main(LINK)
        http.assert_called_with('POST', '/auth/v1/verify', {'type': 'magiclink', 'token_hash': HASH})
        save.assert_called_once()
        self.assertNotIn(HASH, text)

    def test_uppercase_host_accepted(self):
        http, save, _ = self.run_main(LINK.replace('abcdefgh.supabase.co', 'ABCDEFGH.Supabase.CO'))
        http.assert_called_with('POST', '/auth/v1/verify', {'type': 'magiclink', 'token_hash': HASH})

    def test_six_digit_code(self):
        http, save, _ = self.run_main('123456')
        http.assert_called_with('POST', '/auth/v1/verify', {'type': 'email', 'email': 'owner@example.com', 'token': '123456'})
        save.assert_called_once()

    def test_refused_without_sending(self):
        bad = {
            'wrong host': LINK.replace('abcdefgh.supabase.co', 'abcdefgh.supabase.co.evil.example'),
            'http': LINK.replace('https://', 'http://'),
            'port': LINK.replace('.co/', '.co:8443/'),
            'bad port': LINK.replace('.co/', '.co:x/'),
            'userinfo': LINK.replace('https://', 'https://user:pw@'),
            'trailing-dot host': LINK.replace('.co/', '.co./'),
            'backslash': LINK.replace('.co/', '.co\\@evil.example/'),
            'fragment': f'{LINK}#x',
            'arabic digits': '\u0661\u0662\u0663\u0664\u0665\u0666',
            'wrong path': LINK.replace('/auth/v1/verify', '/auth/v1/other'),
            'no token': f'{URL}/auth/v1/verify?type=magiclink',
            'short token': LINK.replace(HASH, HASH[:-2]),
            'two tokens': f'{LINK}&token={HASH}',
            'bad type': LINK.replace('magiclink', 'recovery'),
            'junk': 'hello there',
            'five digits': '12345',
        }
        for name, answer in bad.items():
            with self.subTest(name):
                http, save, text = self.run_main(answer)
                self.assertEqual(http.call_count, 1)  # only the /otp request; verify never sent
                save.assert_not_called()
                self.assertNotIn(HASH[:20], text)
                self.assertIn('Run login.py again', text)

    def test_empty_prints_how_to(self):
        http, save, text = self.run_main('')
        self.assertIn('Copy link address', text)
        save.assert_not_called()


if __name__ == '__main__':
    unittest.main()
