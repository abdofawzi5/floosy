import os, sys, unittest, urllib.error
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import sync  # noqa: E402

PNG = b'\x89PNG\r\n\x1a\nxx'
PNG_URI = sync.logo_data_uri(PNG)


def resp(body, status=200):
    r = mock.MagicMock()
    r.__enter__.return_value = r
    r.status = status
    r.read.return_value = body
    return r


def run(*effects):
    with mock.patch('urllib.request.urlopen', side_effect=list(effects)) as u:
        return sync.fetch_logo('example.com'), u


class FetchLogo(unittest.TestCase):
    def test_first_ok_skips_second(self):
        got, u = run(resp(PNG))
        self.assertEqual(got, PNG_URI)
        self.assertEqual(u.call_count, 1)

    def test_empty_then_png(self):
        self.assertEqual(run(resp(b''), resp(PNG))[0], PNG_URI)

    def test_oversize_then_png(self):
        big = PNG + b'0' * sync.LOGO_MAX
        self.assertEqual(run(resp(big), resp(PNG))[0], PNG_URI)

    def test_oserror_then_png(self):
        self.assertEqual(run(OSError('down'), resp(PNG))[0], PNG_URI)

    def test_both_fail(self):
        self.assertIsNone(run(OSError('down'), resp(b''))[0])

    def test_second_404(self):
        err = urllib.error.HTTPError('u', 404, 'nf', {}, None)
        self.assertIsNone(run(resp(b''), err)[0])
        self.assertIsNone(run(resp(b''), resp(PNG, status=404))[0])

    def test_request_shape(self):
        _, u = run(resp(b''), resp(PNG))
        reqs = [c.args[0] for c in u.call_args_list]
        self.assertEqual([r.full_url for r in reqs],
                         ['https://icons.duckduckgo.com/ip3/example.com.ico',
                          'https://www.google.com/s2/favicons?domain=example.com&sz=64'])
        for r in reqs:
            self.assertEqual(r.get_header('User-agent'), 'Mozilla/5.0')


if __name__ == '__main__':
    unittest.main()
