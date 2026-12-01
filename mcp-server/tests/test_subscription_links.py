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


    def test_category_id(self):
        with mock.patch.object(supa, 'get', return_value=[]), mock.patch.object(supa, 'post', return_value=[{'id': 1}]) as p:
            self.assertFalse(call('set_subscription_link', {**NEW, 'category_id': 'music'})[0])
        self.assertEqual(p.call_args[0][1]['category_id'], 'music')
        with mock.patch.object(supa, 'patch', return_value=[{'id': 3}]) as p:
            self.assertFalse(call('set_subscription_link', {'id': 3, 'category_id': None})[0])
        self.assertEqual(p.call_args[0][1], {'category_id': None})

    def test_category_id_rejected_before_request(self):
        with mock.patch.object(supa, 'get') as g, mock.patch.object(supa, 'post') as po, mock.patch.object(supa, 'patch') as pa:
            for bad in (5, True, 'bad/slug!', '', 'x' * 200, ['a']):
                self.assertTrue(call('set_subscription_link', {**NEW, 'category_id': bad})[0], bad)
            g.assert_not_called(); po.assert_not_called(); pa.assert_not_called()


class TxSubscription(unittest.TestCase):
    def test_sends_only_two_fields_with_claude(self):
        with mock.patch.object(supa, 'patch', return_value=[{'id': 't1'}]) as p:
            self.assertFalse(call('set_transaction_subscription', {'transaction_id': 't1', 'link_id': 7})[0])
            self.assertFalse(call('set_transaction_subscription', {'transaction_id': 't1', 'link_id': None})[0])
        self.assertEqual(p.call_args_list[0][0], ('transactions', {'subscription_link_id': 7, 'subscription_link_source': 'claude'}, {'id': 'eq.t1'}))
        self.assertEqual(p.call_args_list[1][0][1], {'subscription_link_id': None, 'subscription_link_source': 'claude'})

    def test_bad_input_rejected_before_request(self):
        bad = [{'transaction_id': 't1'}, {'link_id': 1}, {'transaction_id': 't1', 'link_id': 0}, {'transaction_id': 't1', 'link_id': 'x'},
               {'transaction_id': 't1', 'link_id': True}, {'transaction_id': 't1', 'link_id': 2 ** 53 + 1},
               {'transaction_id': 'Bad Id!', 'link_id': 1}, {'transaction_id': 't1', 'link_id': 1, 'subscription_link_source': 'manual'}]
        with mock.patch.object(supa, 'patch') as pa:
            for a in bad:
                self.assertTrue(call('set_transaction_subscription', a)[0], a)
            pa.assert_not_called()

    def test_db_refusal_is_clear_error(self):
        err = supa.SupaError('subscription was set by hand', 400)
        with mock.patch.object(supa, 'patch', side_effect=err):
            is_err, text = call('set_transaction_subscription', {'transaction_id': 't1', 'link_id': 2})
        self.assertTrue(is_err)
        self.assertIn('Refused', text)
        self.assertIn('owner', text)

    def test_other_db_error_surfaces_and_missing_row(self):
        with mock.patch.object(supa, 'patch', side_effect=supa.SupaError('boom', 500)):
            is_err, text = call('set_transaction_subscription', {'transaction_id': 't1', 'link_id': 2})
        self.assertTrue(is_err); self.assertIn('boom', text)
        with mock.patch.object(supa, 'patch', return_value=[]):
            self.assertTrue(call('set_transaction_subscription', {'transaction_id': 't1', 'link_id': 2})[0])

    def test_description_asks_user(self):
        self.assertIn('ask the user before calling', server.TOOLS['set_transaction_subscription'][1])


if __name__ == '__main__':
    unittest.main()
