import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sync


class Sniff(unittest.TestCase):
    def test_accepted(self):
        for b, m in [(b'\x89PNG\r\n\x1a\nxx', 'png'), (b'\x00\x00\x01\x00xx', 'x-icon'), (b'GIF87axx', 'gif'),
                     (b'GIF89axx', 'gif'), (b'\xff\xd8\xffxx', 'jpeg'), (b'RIFF\x01\x02\x03\x04WEBPxx', 'webp')]:
            self.assertEqual(sync.sniff_mime(b), m)
            self.assertTrue(sync.logo_data_uri(b).startswith(f'data:image/{m};base64,'))

    def test_rejected(self):
        for b in [b'<svg xmlns="http://www.w3.org/2000/svg"/>', b'<!DOCTYPE html><html>', b'',
                  b'RIFF\x01\x02\x03\x04WAVExx']:
            self.assertIsNone(sync.logo_data_uri(b))

    def test_size_limit(self):
        png = b'\x89PNG\r\n\x1a\n'
        self.assertIsNotNone(sync.logo_data_uri(png + b'0' * (sync.LOGO_MAX - 8)))
        self.assertIsNone(sync.logo_data_uri(png + b'0' * (sync.LOGO_MAX - 7)))


class Domain(unittest.TestCase):
    def test_good(self):
        for d in ['example.com', 'a-b.example.co', 'x1.y2.example.org']:
            self.assertTrue(sync.valid_domain(d), d)

    def test_bad(self):
        for d in ['', None, 5, 'Example.com', 'example', 'https://example.com', 'example.com/x', 'example.com?a=1',
                  'exa mple.com', '-a.com', 'a-.com', 'a..com', 'a.c', 'example.com:80', 'user@example.com',
                  'a.com\n', ('a' * 64) + '.com', ('a.' * 127) + 'com']:
            self.assertFalse(sync.valid_domain(d), repr(d))


if __name__ == '__main__':
    unittest.main()


class Args(unittest.TestCase):
    def test_unknown_flag_exits_before_sync(self):
        for flag in ('--help', '--bogus'):
            old = sys.argv
            sys.argv = ['sync.py', flag]
            try:
                with self.assertRaises(SystemExit) as c:
                    sync.main()
            finally:
                sys.argv = old
            self.assertEqual(c.exception.code, 2)
