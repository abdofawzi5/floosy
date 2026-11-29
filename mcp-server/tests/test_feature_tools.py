"""Tests for flag, worth-it, letter and tag-range tools. Made-up data; supa is stubbed, no network.
Run: python3 -I -m unittest discover -s mcp-server/tests"""
import sys, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import server, supa

RID = '123e4567-e89b-12d3-a456-426614174000'


def call(name, args):
    r = server.call_tool(name, args)
    return r.get('isError', False), r['content'][0]['text']


class Feature(unittest.TestCase):
    def test_write_descriptions_ask_first(self):
        for n in ('set_flag', 'set_worth_it', 'store_letter', 'add_tag_range', 'edit_tag_range', 'delete_tag_range'):
            self.assertIn('ask the user before calling', server.TOOLS[n][1])
        for n in ('get_flags', 'letter_inputs'):
            self.assertNotIn('ask the user', server.TOOLS[n][1])

    def test_flags(self):
        with mock.patch.object(supa, 'get', return_value=[{'features': {'checkin': True, 'fees': False}}]):
            err, text = call('get_flags', {})
        self.assertFalse(err)
        self.assertEqual(len(server.FLAG_KEYS), 11)
        self.assertIn('"checkin": true', text)
        self.assertIn('"heatmap": false', text)

    def test_set_flag_merges(self):
        with mock.patch.object(supa, 'get', return_value=[{'features': {'checkin': True}}]), \
             mock.patch.object(supa, 'patch', return_value=[{'id': True}]) as p:
            self.assertFalse(call('set_flag', {'key': 'fees', 'on': True})[0])
        self.assertEqual(p.call_args[0][1], {'features': {'checkin': True, 'fees': True}})

    def test_set_flag_rejects(self):
        with mock.patch.object(supa, 'get') as g, mock.patch.object(supa, 'patch') as p:
            for a in ({'key': 'nope', 'on': True}, {'key': 'fees', 'on': 'yes'}, {'key': 'fees'}, {'key': 'fees', 'on': 1}):
                self.assertTrue(call('set_flag', a)[0], a)
            g.assert_not_called(); p.assert_not_called()

    def test_worth_it(self):
        with mock.patch.object(supa, 'patch', return_value=[{'id': 't1'}]) as p:
            for v in (True, False, None):
                self.assertFalse(call('set_worth_it', {'transaction_id': 't1', 'value': v})[0])
                self.assertEqual(p.call_args[0][1], {'worth_it': v})
            for a in ({'transaction_id': 't1'}, {'transaction_id': 't1', 'value': 'yes'}, {'transaction_id': 'a)or(1', 'value': True}):
                self.assertTrue(call('set_worth_it', a)[0], a)
        with mock.patch.object(supa, 'patch', return_value=[]):
            self.assertTrue(call('set_worth_it', {'transaction_id': 't1', 'value': True})[0])

    def test_letter_inputs(self):
        def fake(table, params):
            if table == 'v_monthly_summary':
                return [{'month': '2026-01', 'category_id': 'food', 'spent_egp': 100}, {'month': '2025-12', 'category_id': 'food', 'spent_egp': 40},
                        {'month': '2025-12', 'category_id': 'fun', 'spent_egp': 500}]
            if table == 'v_monthly_regret':
                return [{'month': '2026-01', 'category_id': 'food', 'regret_egp': 25, 'tx_count': 1}]
            return []
        with mock.patch.object(supa, 'get', side_effect=fake):
            out = server.letter_inputs({'month': '2026-01'})
        self.assertEqual(out['previous_month'], '2025-12')
        self.assertEqual(out['biggest_changes'][0]['category_id'], 'fun')
        self.assertEqual(out['biggest_changes'][0]['egp_change'], -500)
        self.assertEqual(out['regret_total_egp'], 25)
        self.assertTrue(call('letter_inputs', {'month': '2026-13'})[0])

    def test_store_letter_update_then_insert(self):
        a = {'month': '2026-01', 'lang': 'en', 'body': ' Hello. '}
        with mock.patch.object(supa, 'patch', return_value=[{}]) as p, mock.patch.object(supa, 'post') as q:
            self.assertFalse(call('store_letter', a)[0])
            self.assertEqual(p.call_args[0][1], {'body': 'Hello.'})
            q.assert_not_called()
        with mock.patch.object(supa, 'patch', return_value=[]), mock.patch.object(supa, 'post', return_value=[{}]) as q:
            self.assertFalse(call('store_letter', a)[0])
            self.assertEqual(q.call_args[0][1], {'month': '2026-01-01', 'lang': 'en', 'body': 'Hello.'})

    def test_store_letter_rejects(self):
        with mock.patch.object(supa, 'patch') as p, mock.patch.object(supa, 'post') as q:
            for a in ({'month': '2026-01', 'lang': 'fr', 'body': 'x'}, {'month': '2026-01', 'lang': 'en', 'body': 'x' * 4001},
                      {'month': '2026-01', 'lang': 'en', 'body': '  '}, {'month': '2026-01', 'lang': 'en', 'body': 'a\x00b'},
                      {'month': '2026-01', 'lang': 'en', 'body': 5}, {'month': 'Jan', 'lang': 'en', 'body': 'x'}):
                self.assertTrue(call('store_letter', a)[0], a)
            p.assert_not_called(); q.assert_not_called()
        with mock.patch.object(supa, 'patch', return_value=[{}]):
            self.assertFalse(call('store_letter', {'month': '2026-01', 'lang': 'ar', 'body': 'x' * 4000})[0])

    def test_tag_ranges(self):
        with mock.patch.object(supa, 'post', return_value=[{}]) as p:
            self.assertFalse(call('add_tag_range', {'tag_id': 'trip', 'since': '2026-01-01', 'until': '2026-01-05'})[0])
            self.assertEqual(p.call_args[0][1], {'tag_id': 'trip', 'since': '2026-01-01', 'until': '2026-01-05'})
            for a in ({'tag_id': 'trip', 'since': '2026-01-06', 'until': '2026-01-05'}, {'tag_id': 'trip', 'since': '2026-01-01'},
                      {'since': '2026-01-01', 'until': '2026-01-05'}, {'tag_id': 'trip', 'since': '2026-02-30', 'until': '2026-03-01'}):
                self.assertTrue(call('add_tag_range', a)[0], a)
            self.assertEqual(p.call_count, 1)
        with mock.patch.object(supa, 'patch', return_value=[{}]) as p:
            self.assertFalse(call('edit_tag_range', {'id': RID, 'until': '2026-02-01'})[0])
            self.assertEqual(p.call_args[0][1], {'until': '2026-02-01'})
            self.assertEqual(p.call_args[0][2], {'id': 'eq.' + RID})
            self.assertTrue(call('edit_tag_range', {'id': RID})[0])
            self.assertTrue(call('edit_tag_range', {'id': 'x)or(1', 'until': '2026-02-01'})[0])
        with mock.patch.object(supa, 'delete', return_value=[{}]) as d:
            self.assertFalse(call('delete_tag_range', {'id': RID})[0])
            self.assertEqual(d.call_args[0][1], {'id': 'eq.' + RID})
            self.assertTrue(call('delete_tag_range', {'id': 'nope'})[0])
        with mock.patch.object(supa, 'delete', return_value=[]):
            self.assertTrue(call('delete_tag_range', {'id': RID})[0])


if __name__ == '__main__':
    unittest.main()
