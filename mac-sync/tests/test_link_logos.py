import io, os, sys, unittest
from contextlib import redirect_stdout
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import sync  # noqa: E402

CFG = {'token': 'zztest-token', 'supabase_url': 'https://example.invalid', 'publishable_key': 'zztest-key'}
LINKS = sync.LOGO_KINDS[1]
PNG = 'data:image/png;base64,iVBORw0KGgo='


def run(kind, todo, fetched=PNG, save=(200, {'saved': 1, 'empty': 0, 'skipped': 0})):
    """Run fill_logos with stubbed RPCs and fetch; return (rpc calls, fetched domains, printed text)."""
    calls = []

    def rpc(cfg, fn, args):
        calls.append((fn, args))
        return todo if fn == kind[0] else save

    out = io.StringIO()
    with mock.patch.object(sync, 'fx_rpc', side_effect=rpc), \
         mock.patch.object(sync, 'fetch_logo', return_value=fetched) as f, redirect_stdout(out):
        sync.fill_logos(CFG, kind)
    return calls, [c.args[0] for c in f.call_args_list], out.getvalue()


class LinkLogos(unittest.TestCase):
    def test_kinds(self):
        self.assertEqual([k[:3] for k in sync.LOGO_KINDS],
                         [('merchant_logo_todo', 'set_merchant_logos', 'merchant_id'),
                          ('link_logo_todo', 'set_link_logos', 'link_id')])

    def test_valid_links_fetched_and_saved(self):
        calls, fetched, _ = run(LINKS, (200, [{'link_id': 7, 'app_domain': 'app.example.com'},
                                              {'link_id': 8, 'app_domain': 'other.example.org'}]))
        self.assertEqual(fetched, ['app.example.com', 'other.example.org'])
        self.assertEqual(calls[0], ('link_logo_todo', {'token': 'zztest-token'}))
        self.assertEqual(calls[1], ('set_link_logos', {'p': {'token': 'zztest-token', 'logos': [
            {'link_id': 7, 'app_domain': 'app.example.com', 'logo_data': PNG},
            {'link_id': 8, 'app_domain': 'other.example.org', 'logo_data': PNG}]}}))

    def test_miss_sent_as_null(self):
        calls, _, _ = run(LINKS, (200, [{'link_id': 3, 'app_domain': 'app.example.com'}]), fetched=None)
        self.assertIsNone(calls[1][1]['p']['logos'][0]['logo_data'])

    def test_bad_rows_skipped_never_fetched(self):
        bad = [{'link_id': '7', 'app_domain': 'app.example.com'}, {'link_id': True, 'app_domain': 'app.example.com'},
               {'link_id': 1.5, 'app_domain': 'app.example.com'}, {'link_id': 2, 'app_domain': 'https://example.com'},
               {'link_id': 2, 'app_domain': '127.0.0.1'}, {'app_domain': 'app.example.com'}, 'x', None]
        calls, fetched, out = run(LINKS, (200, bad))
        self.assertEqual(fetched, [])
        self.assertEqual([c[0] for c in calls], ['link_logo_todo'])
        self.assertIn('Link logos: 0 saved, 0 none, 8 skipped', out)

    def test_only_domain_and_id_sent(self):
        calls, _, _ = run(LINKS, (200, [{'link_id': 7, 'app_domain': 'app.example.com', 'name': 'ZZTEST', 'amount': 9}]))
        self.assertEqual(set(calls[1][1]['p']['logos'][0]), {'link_id', 'app_domain', 'logo_data'})

    def test_not_applied_404_skips(self):
        calls, fetched, out = run(LINKS, (404, None))
        self.assertEqual((len(calls), fetched), (1, []))
        self.assertIn('link_logo_todo not available yet', out)

    def test_save_failure_reported(self):
        _, _, out = run(LINKS, (200, [{'link_id': 7, 'app_domain': 'app.example.com'}]), save=(500, None))
        self.assertIn('Link logos: saving failed (status 500)', out)

    def test_merchant_kind_unchanged(self):
        calls, fetched, _ = run(sync.LOGO_KINDS[0], (200, [{'merchant_id': 'ZZTEST SHOP', 'app_domain': 'shop.example.com'},
                                                           {'merchant_id': 5, 'app_domain': 'shop.example.com'}]))
        self.assertEqual(fetched, ['shop.example.com'])
        self.assertEqual(calls[1][0], 'set_merchant_logos')
        self.assertEqual(calls[1][1]['p']['logos'], [{'merchant_id': 'ZZTEST SHOP', 'app_domain': 'shop.example.com', 'logo_data': PNG}])

    def test_safe_runs_both_kinds_even_if_one_raises(self):
        seen = []

        def boom(cfg, kind):
            seen.append(kind[0])
            raise RuntimeError('x')

        out = io.StringIO()
        with mock.patch.object(sync, 'fill_logos', side_effect=boom), redirect_stdout(out):
            sync.fill_logos_safe(CFG)
        self.assertEqual(seen, ['merchant_logo_todo', 'link_logo_todo'])
        self.assertIn('Link logos: failed (RuntimeError)', out.getvalue())


if __name__ == '__main__':
    unittest.main()
