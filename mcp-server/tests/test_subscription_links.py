"""Tests for subscription link tools. Made-up data; supa is stubbed, no network.
Run: python3 -I -m unittest discover -s mcp-server/tests"""
import sys, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import server, supa


def call(name, args):
    r = server.call_tool(name, args)
    return r.get('isError', False), r['content'][0]['text']


NEW = {'merchant_id': 'm1', 'currency': 'EGP', 'amount': 99.5, 'name': 'Demo Music'}


class Links(unittest.TestCase):
    def test_descriptions(self):
        for n in ('set_subscription_link', 'delete_subscription_link'):
            self.assertIn('ask the user before calling', server.TOOLS[n][1])
        self.assertNotIn('ask the user', server.TOOLS['list_subscription_links'][1])

    def test_list(self):
        with mock.patch.object(supa, 'get', return_value=[{'id': 1}]) as g:
            self.assertFalse(call('list_subscription_links', {})[0])
        self.assertEqual(g.call_args[0][0], 'subscription_links')

    def test_insert_when_no_match(self):
        with mock.patch.object(supa, 'get', return_value=[]), mock.patch.object(supa, 'post', return_value=[{'id': 1}]) as p:
            self.assertFalse(call('set_subscription_link', {**NEW, 'cycle': 'Monthly', 'next_renewal': '2026-12-31'})[0])
        self.assertEqual(p.call_args[0][1]['cycle'], 'Monthly')

    def test_upsert_updates_match(self):
        with mock.patch.object(supa, 'get', return_value=[{'id': 5}]), \
             mock.patch.object(supa, 'patch', return_value=[{'id': 5}]) as p, mock.patch.object(supa, 'post') as po:
            self.assertFalse(call('set_subscription_link', NEW)[0])
        self.assertEqual(p.call_args[0][2]['merchant_id'], 'eq.m1')
        po.assert_not_called()

    def test_no_merchant_inserts(self):
        b = {k: v for k, v in NEW.items() if k != 'merchant_id'}
        with mock.patch.object(supa, 'get') as g, mock.patch.object(supa, 'post', return_value=[{'id': 2}]):
            self.assertFalse(call('set_subscription_link', b)[0])
        g.assert_not_called()

    def test_update_by_id_clears(self):
        with mock.patch.object(supa, 'patch', return_value=[{'id': 3}]) as p:
            self.assertFalse(call('set_subscription_link', {'id': 3, 'plan': None, 'name': 'New'})[0])
        self.assertEqual(p.call_args[0][1], {'plan': None, 'name': 'New'})

    def test_rejects_before_request(self):
        bad = [{**NEW, 'currency': 'egp'}, {**NEW, 'amount': 0}, {**NEW, 'amount': True}, {**NEW, 'name': 'x' * 81},
               {**NEW, 'name': 'a\x01b'}, {**NEW, 'cycle': 'Daily'}, {**NEW, 'amount': 9.999}, {**NEW, 'name': None}, {'id': 3, 'name': None}, {**NEW, 'next_renewal': '2026-13-01'},
               {**NEW, 'app_domain': 'Bad Domain'}, {**NEW, 'note': 'n' * 501}, {**NEW, 'extra': 1},
               {'currency': 'EGP', 'amount': 1}, {'id': 3}, {'id': 0, 'name': 'x'}]
        with mock.patch.object(supa, 'get') as g, mock.patch.object(supa, 'post') as po, mock.patch.object(supa, 'patch') as pa:
            for a in bad:
                self.assertTrue(call('set_subscription_link', a)[0], a)
            g.assert_not_called(); po.assert_not_called(); pa.assert_not_called()

    def test_unknown_merchant_error_surfaces(self):
        err = supa.SupaError('foreign key violation', 409)
        with mock.patch.object(supa, 'get', return_value=[]), mock.patch.object(supa, 'post', side_effect=err):
            is_err, text = call('set_subscription_link', {**NEW, 'merchant_id': 'zz-nope'})
        self.assertTrue(is_err)
        self.assertIn('foreign key', text)

    def test_delete(self):
        with mock.patch.object(supa, 'delete', return_value=[{'id': 4}]) as d:
            self.assertFalse(call('delete_subscription_link', {'id': 4})[0])
        self.assertEqual(d.call_args[0][1], {'id': 'eq.4'})
        with mock.patch.object(supa, 'delete', return_value=[]):
            self.assertTrue(call('delete_subscription_link', {'id': 4})[0])
        with mock.patch.object(supa, 'delete') as d:
            self.assertTrue(call('delete_subscription_link', {})[0])
            self.assertTrue(call('delete_subscription_link', {'id': 'x'})[0])
            d.assert_not_called()


if __name__ == '__main__':
    unittest.main()
