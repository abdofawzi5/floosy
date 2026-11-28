import http.client, io, json, os, sys, unittest, urllib.error
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import sync  # noqa: E402


def reply(cur, v):
    return io.BytesIO(json.dumps({'date': '2026-01-05', cur.lower(): {'egp': v}}).encode())


class RateFromReply(unittest.TestCase):
    def test_ok(self):
        self.assertEqual(sync.rate_from_reply({'usd': {'egp': 50.5}}, 'USD'), 50.5)

    def test_rejected(self):
        for obj in ({'usd': {'egp': 0.5}}, {'usd': {'egp': 5000}}, {'usd': {}}, {'usd': {'egp': 'x'}}, {'usd': {'egp': '50'}}, {'usd': {'egp': True}}, {}, None, []):
            self.assertIsNone(sync.rate_from_reply(obj, 'USD'))

    def test_other_currency_bounds(self):
        self.assertEqual(sync.rate_from_reply({'jpy': {'egp': 0.33}}, 'JPY'), 0.33)
        self.assertIsNone(sync.rate_from_reply({'jpy': {'egp': 0.0001}}, 'JPY'))


class FetchRate(unittest.TestCase):
    def test_primary(self):
        with mock.patch('urllib.request.urlopen', return_value=reply('USD', 50)) as m:
            self.assertEqual(sync.fetch_rate('USD', '2026-01-05'), 50)
        self.assertEqual(m.call_count, 1)

    def test_mirror_after_primary_down(self):
        seq = [urllib.error.URLError('down'), reply('EUR', 55)]
        with mock.patch('urllib.request.urlopen', side_effect=seq) as m:
            self.assertEqual(sync.fetch_rate('EUR', '2026-01-05'), 55)
        self.assertIn('currency-api.pages.dev', m.call_args[0][0].full_url)

    def test_both_down(self):
        with mock.patch('urllib.request.urlopen', side_effect=urllib.error.URLError('down')):
            with self.assertRaises(sync.FxDown):
                sync.fetch_rate('USD', '2026-01-05')

    def test_http_error_is_not_down(self):
        err = urllib.error.HTTPError('u', 404, 'nf', {}, None)
        with mock.patch('urllib.request.urlopen', side_effect=err):
            self.assertIsNone(sync.fetch_rate('USD', '2026-01-05'))

    def test_http_exception_is_failed_fetch(self):
        with mock.patch('urllib.request.urlopen', side_effect=http.client.IncompleteRead(b'')):
            self.assertIsNone(sync.fetch_rate('USD', '2026-01-05'))

    def test_bad_replies(self):
        with mock.patch('urllib.request.urlopen', side_effect=[reply('USD', 0.1), io.BytesIO(b'not json')]):
            self.assertIsNone(sync.fetch_rate('USD', '2026-01-05'))

    def test_request_holds_only_date_and_currency(self):
        with mock.patch('urllib.request.urlopen', return_value=reply('USD', 50)) as m:
            sync.fetch_rate('USD', '2026-01-05')
        req = m.call_args[0][0]
        self.assertNotIn('?', req.full_url)
        self.assertTrue(req.full_url.startswith('https://'))
        self.assertEqual(req.headers, {'User-agent': 'Mozilla/5.0'})
        self.assertIsNone(req.data)


class FillRates(unittest.TestCase):
    cfg = {'supabase_url': 'https://x.test', 'publishable_key': 'k', 'token': 'secret'}

    def test_missing_rpc_skips(self):
        with mock.patch.object(sync, 'fx_rpc', return_value=(404, None)) as m, mock.patch.object(sync, 'fetch_rate') as f:
            sync.fill_rates(self.cfg)
        self.assertEqual(m.call_count, 1)
        f.assert_not_called()

    def test_sends_good_rates_only(self):
        pend = [{'currency': 'USD', 'day': '2026-01-05'}, {'currency': 'EUR', 'day': '2026-01-06'}]
        calls = []

        def fake(cfg, fn, args):
            calls.append((fn, args))
            return (200, pend) if fn == 'pending_fx_dates' else (200, {})
        with mock.patch.object(sync, 'fx_rpc', side_effect=fake), \
                mock.patch.object(sync, 'fetch_rate', side_effect=[50.0, None]):
            sync.fill_rates(self.cfg)
        self.assertEqual(calls[1][1]['p']['rates'], [{'currency': 'USD', 'day': '2026-01-05', 'egp_per_unit': 50.0}])

    def test_malformed_rows_skipped(self):
        pend = ['x', None, {'day': '2026-01-05'}, {'currency': 'EGP', 'day': '2026-01-05'},
                {'currency': 'usd', 'day': '2026-01-05'}, {'currency': 'USD', 'day': '5/1/2026'},
                {'currency': 'USD', 'day': '2026-01-05'}]
        with mock.patch.object(sync, 'fx_rpc', side_effect=[(200, pend), (200, {})]) as m, \
                mock.patch.object(sync, 'fetch_rate', return_value=50.0) as f:
            sync.fill_rates(self.cfg)
        f.assert_called_once_with('USD', '2026-01-05')
        self.assertEqual(len(m.call_args[0][2]['p']['rates']), 1)

    def test_non_list_reply_skips(self):
        with mock.patch.object(sync, 'fx_rpc', return_value=(200, {'a': 1})) as m, mock.patch.object(sync, 'fetch_rate') as f:
            sync.fill_rates(self.cfg)
        self.assertEqual(m.call_count, 1)
        f.assert_not_called()

    def test_early_dates_skipped_without_http(self):
        pend = [{'currency': 'USD', 'day': '2024-03-01'}, {'currency': 'USD', 'day': '2024-03-02'}]
        with mock.patch.object(sync, 'fx_rpc', side_effect=[(200, pend), (200, {})]), \
                mock.patch.object(sync, 'fetch_rate', return_value=50.0) as f, mock.patch('builtins.print') as pr:
            sync.fill_rates(self.cfg)
        f.assert_called_once_with('USD', '2024-03-02')
        self.assertIn('1 dates need a rate by hand', pr.call_args[0][0])

    def test_safe_wrapper_swallows_everything(self):
        with mock.patch.object(sync, 'fill_rates', side_effect=http.client.IncompleteRead(b'')), mock.patch('builtins.print') as pr:
            sync.fill_rates_safe(self.cfg)
        self.assertIn('IncompleteRead', pr.call_args[0][0])

    def test_stops_after_network_down(self):
        pend = [{'currency': 'USD', 'day': '2026-01-0%d' % i} for i in range(1, 5)]
        with mock.patch.object(sync, 'fx_rpc', return_value=(200, pend)), \
                mock.patch.object(sync, 'fetch_rate', side_effect=sync.FxDown) as f:
            sync.fill_rates(self.cfg)
        self.assertEqual(f.call_count, 1)

    def test_time_budget(self):
        pend = [{'currency': 'USD', 'day': '2026-01-0%d' % i} for i in range(1, 5)]
        with mock.patch.object(sync, 'fx_rpc', return_value=(200, pend)), \
                mock.patch.object(sync, 'fetch_rate', return_value=None) as f, \
                mock.patch('time.monotonic', side_effect=[0, 1, sync.FX_BUDGET + 1]):
            sync.fill_rates(self.cfg)
        self.assertEqual(f.call_count, 1)

    def test_refuses_http_redirect(self):
        h = sync.HttpsOnlyRedirect()
        req = urllib.request.Request('https://a.test/x')
        with self.assertRaises(urllib.error.URLError):
            h.redirect_request(req, None, 302, 'Found', {}, 'http://a.test/x')
        self.assertIsNotNone(h.redirect_request(req, None, 302, 'Found', {}, 'https://b.test/x'))

    def test_fx_rpc_never_raises(self):
        with mock.patch('urllib.request.urlopen', side_effect=urllib.error.URLError('x')):
            self.assertEqual(sync.fx_rpc(self.cfg, 'pending_fx_dates', {}), (0, None))


if __name__ == '__main__':
    unittest.main()
