"""Stubbed tests for the write tools. Made-up data; supa is mocked, no network. Run: python3 -I mcp-server/test_write_tools.py"""
import os, sys, unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import server, supa


def call(name, args):
    r = server.call_tool(name, args)
    return r.get('isError', False), r['content'][0]['text']


class WriteTools(unittest.TestCase):
    def test_write_descriptions_ask_first(self):
        for n in ('set_merchant_category', 'add_rule', 'edit_rule', 'add_manual_transaction', 'edit_manual_transaction',
                  'tag_transaction', 'untag_transaction', 'set_rate'):
            self.assertIn('ask the user before calling', server.TOOLS[n][1])

    def test_no_delete_or_raw_tools(self):
        self.assertFalse([n for n in server.TOOLS if ('delete' in n and n != 'delete_tag_range') or 'sql' in n])

    def test_add_manual_cash(self):
        with mock.patch.object(supa, 'post', return_value=[{'id': 'manual:x'}]) as p:
            err, _ = call('add_manual_transaction', {'occurred_at': '2026-01-05', 'kind': 'cash_expense', 'amount': 12.5,
                          'description': 'Test shop', 'currency': 'EGP', 'category_override': 'groceries'})
        self.assertFalse(err)
        body = p.call_args[0][1]
        self.assertEqual(body['source'], 'manual')
        self.assertNotIn('id', body)

    def test_manual_rejects(self):
        base = {'occurred_at': '2026-01-05', 'amount': 5, 'description': 'x', 'currency': 'EGP'}
        with mock.patch.object(supa, 'post') as p:
            for extra in ({'kind': 'declined'}, {'kind': 'charge'},  # charge needs account
                          {'kind': 'cash_expense', 'account_id': 'CIB:0000'}, {'kind': 'charge', 'account_id': 'A', 'source': 'sms'},
                          {'kind': 'charge', 'account_id': 'A', 'amount': -1}, {'kind': 'charge', 'account_id': 'A', 'currency': 'egp'},
                          {'kind': 'charge', 'account_id': 'A', 'occurred_at': '2999-01-01'}):
                self.assertTrue(call('add_manual_transaction', {**base, **extra})[0], extra)
            p.assert_not_called()

    def test_cash_pairing(self):
        base = {'occurred_at': '2026-01-05', 'amount': 5, 'description': 'x', 'currency': 'EGP', 'category_override': 'groceries'}
        with mock.patch.object(supa, 'post', return_value=[{'id': 'm'}]) as p:
            for acc in ({}, {'account_id': 'cash'}):
                self.assertFalse(call('add_manual_transaction', {**base, 'kind': 'cash_expense', **acc})[0])
                self.assertEqual(p.call_args[0][1]['account_id'], 'cash')
            n = p.call_count
            self.assertTrue(call('add_manual_transaction', {**base, 'kind': 'charge', 'account_id': 'cash'})[0])
            self.assertEqual(p.call_count, n)

    def test_edit_cash_pairing(self):
        with mock.patch.object(supa, 'patch', return_value=[{'id': 'm'}]) as p:
            self.assertFalse(call('edit_manual_transaction', {'id': 'm', 'kind': 'cash_expense'})[0])
            self.assertEqual(p.call_args[0][1]['account_id'], 'cash')
            n = p.call_count
            for bad in ({'kind': 'charge'}, {'kind': 'charge', 'account_id': 'cash'}, {'account_id': 'cash'},
                        {'kind': 'cash_expense', 'account_id': 'CIB:0000'}):
                self.assertTrue(call('edit_manual_transaction', {'id': 'm', **bad})[0], bad)
            self.assertEqual(p.call_count, n)

    def test_statement_tools_refuse_cash(self):
        row = [{'date': '2026-01-05', 'amount': 5, 'currency': 'EGP', 'kind': 'charge', 'ref': 'r1'}]
        with mock.patch.object(supa, 'get') as g, mock.patch.object(supa, 'post') as p:
            for n in ('match_statement_rows', 'import_statement_rows'):
                self.assertTrue(call(n, {'account_id': 'cash', 'rows': row})[0])
            g.assert_not_called(); p.assert_not_called()

    def test_edit_manual_only_filters_source(self):
        with mock.patch.object(supa, 'patch', return_value=[{'id': 'manual:x'}]) as p:
            self.assertFalse(call('edit_manual_transaction', {'id': 'manual:x', 'amount': 3, 'fx_rate': 50})[0])
        self.assertEqual(p.call_args[0][2]['source'], 'eq.manual')
        self.assertEqual(p.call_args[0][1]['fx_source'], 'manual')

    def test_edit_not_found_is_error(self):
        with mock.patch.object(supa, 'patch', return_value=[]):
            self.assertTrue(call('edit_manual_transaction', {'id': 'sms:1', 'amount': 3})[0])

    def test_filter_injection_rejected(self):
        with mock.patch.object(supa, 'patch') as p:
            self.assertTrue(call('set_merchant_category', {'merchant_id': 'a' * 121, 'category_id': 'x'})[0])
            self.assertTrue(call('edit_manual_transaction', {'id': 'a)or(1', 'amount': 3})[0])
            p.assert_not_called()

    def test_db_rejection_passes_message(self):
        with mock.patch.object(supa, 'post', side_effect=supa.SupaError('violates row-level security')):
            err, text = call('tag_transaction', {'transaction_id': 't1', 'tag_id': 'g1'})
        self.assertTrue(err)
        self.assertIn('row-level security', text)

    def test_untag_and_rate(self):
        with mock.patch.object(supa, 'delete', return_value=[{'tag_id': 'g1'}]) as d:
            self.assertFalse(call('untag_transaction', {'transaction_id': 't1', 'tag_id': 'g1'})[0])
        self.assertEqual(d.call_args[0][1], {'transaction_id': 'eq.t1', 'tag_id': 'eq.g1'})
        with mock.patch.object(supa, 'patch', return_value=[]), mock.patch.object(supa, 'post', return_value=[{}]) as p:
            self.assertFalse(call('set_rate', {'month': '2026-02', 'egp_per_usd': 50})[0])
        self.assertEqual(p.call_args[0][1]['source'], 'manual')
        self.assertTrue(call('set_rate', {'month': '2026-02', 'egp_per_usd': 5000})[0])

    def test_rule_edit(self):
        with mock.patch.object(supa, 'patch', return_value=[{'id': 1}]) as p:
            self.assertFalse(call('edit_rule', {'id': 1, 'priority': 5})[0])
            self.assertTrue(call('edit_rule', {'id': 1})[0])
        self.assertEqual(p.call_args[0][2], {'id': 'eq.1'})


if __name__ == '__main__':
    unittest.main()
