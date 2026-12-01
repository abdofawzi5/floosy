"""Tests for statement matching and import. Made-up rows only; supa is stubbed, no network.
Run: python3 -I -m unittest discover -s mcp-server/tests"""
import sys, unittest
from datetime import date, timedelta
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import server, statement_match, supa

BATCH = '123e4567-e89b-12d3-a456-426614174000'


def call(name, args):
    r = server.call_tool(name, args)
    return r.get('isError', False), r['content'][0]['text']


def tx(i, day, amount=100, cur='EGP'):
    return {'id': i, 'occurred_at': f'{day}T10:00:00+00:00', 'amount': amount, 'currency': cur}


def row(day, amount=100, cur='EGP'):
    return {'date': date.fromisoformat(day), 'amount': amount, 'currency': cur}


class Matcher(unittest.TestCase):
    def test_match_new_and_window(self):
        ex = [tx('a', '2026-01-10'), tx('b', '2026-01-20', 50)]
        out = statement_match.match([row('2026-01-13'), row('2026-01-14'), row('2026-01-20', 50, 'USD'), row('2026-01-20', 51)], ex)
        self.assertEqual([o['status'] for o in out], ['matched', 'new', 'new', 'new'])
        self.assertEqual(out[0]['transaction_id'], 'a')

    def test_one_transaction_one_row(self):
        out = statement_match.match([row('2026-01-10'), row('2026-01-11')], [tx('a', '2026-01-10')])
        self.assertEqual([o['status'] for o in out], ['ambiguous', 'ambiguous'])

    def test_two_candidates_reported(self):
        out = statement_match.match([row('2026-01-10')], [tx('a', '2026-01-09'), tx('b', '2026-01-11')])
        self.assertEqual(out[0], {'index': 0, 'status': 'ambiguous', 'candidates': ['a', 'b']})

    def test_days_option(self):
        self.assertEqual(statement_match.match([row('2026-01-15')], [tx('a', '2026-01-10')], 5)[0]['status'], 'matched')
        self.assertEqual(statement_match.match([row('2026-01-15')], [tx('a', '2026-01-10')], 4)[0]['status'], 'new')


class Match(unittest.TestCase):
    def test_tool_filters_by_account(self):
        args = {'account_id': 'CIB:0000', 'rows': [{'date': '2026-01-10', 'amount': 100, 'currency': 'EGP'}]}
        with mock.patch.object(supa, 'get', return_value=[tx('a', '2026-01-11')]) as g:
            err, text = call('match_statement_rows', args)
        self.assertFalse(err)
        self.assertIn('"matched"', text)
        self.assertEqual(g.call_args[0][1]['account_id'], 'eq.CIB:0000')
        self.assertEqual(g.call_args[0][0], 'transactions')  # v_transactions hides SMS rows (020), so they would look new

    def test_refuses_when_fetch_hits_limit(self):
        args = {'account_id': 'CIB:0000', 'rows': [{'date': '2026-01-10', 'amount': 100, 'currency': 'EGP'}]}
        with mock.patch.object(supa, 'get', return_value=[tx(str(i), '2026-01-11', 1) for i in range(500)]) as g:
            err, text = call('match_statement_rows', args)
        self.assertTrue(err)
        self.assertIn('Split', text)
        self.assertEqual(g.call_args[0][1]['order'], 'occurred_at.asc')

    def test_rejects(self):
        good = {'date': '2026-01-10', 'amount': 100, 'currency': 'EGP'}
        bad = [{'account_id': 'CIB:0000', 'rows': []}, {'account_id': 'a)or(1', 'rows': [good]},
               {'account_id': 'CIB:0000', 'rows': [{**good, 'amount': 0}]},
               {'account_id': 'CIB:0000', 'rows': [{**good, 'currency': 'egp'}]},
               {'account_id': 'CIB:0000', 'rows': [{**good, 'date': '10/01/2026'}]},
               {'account_id': 'CIB:0000', 'rows': [{**good, 'id': 'x'}]},
               {'account_id': 'CIB:0000', 'rows': [good], 'days': 99}]
        with mock.patch.object(supa, 'get') as g:
            for a in bad:
                self.assertTrue(call('match_statement_rows', a)[0], a)
            g.assert_not_called()


class Import(unittest.TestCase):
    def rows(self, **kw):
        return [{'date': '2026-01-10', 'amount': 12.5, 'currency': 'EGP', 'kind': 'charge', 'ref': 'r1', **kw}]

    def run_import(self, rows, inserted=1):
        with mock.patch.object(supa, 'get', return_value=[{'bank': 'CIB'}]), \
             mock.patch.object(supa, 'post', return_value=[{}] * inserted) as p:
            return call('import_statement_rows', {'account_id': 'CIB:0000', 'rows': rows}), p

    def test_descriptions_ask_first(self):
        for n in ('import_statement_rows', 'undo_statement_import'):
            self.assertIn('ask the user before calling', server.TOOLS[n][1])
        self.assertNotIn('ask the user', server.TOOLS['match_statement_rows'][1])

    def test_import_body(self):
        (err, text), p = self.run_import(self.rows(description='made-up shop'))
        self.assertFalse(err)
        path, body, params, prefer = p.call_args[0]
        self.assertEqual((path, params), ('transactions', {'on_conflict': 'statement_ref'}))
        self.assertIn('ignore-duplicates', prefer)
        b = body[0]
        self.assertEqual((b['source'], b['statement_ref'], b['account_id']), ('statement', 'CIB:r1', 'CIB:0000'))
        self.assertNotIn('id', b); self.assertNotIn('bank', b)
        self.assertIn('"imported": 1', text)

    def test_reimport_is_noop(self):
        (err, text), _ = self.run_import(self.rows(), inserted=0)
        self.assertFalse(err)
        self.assertIn('"imported": 0', text)
        self.assertIn('"skipped_duplicates": 1', text)

    def test_one_batch_id_for_all_rows(self):
        (_, _), p = self.run_import(self.rows() + self.rows(ref='r2'), 2)
        self.assertEqual(len({b['statement_batch'] for b in p.call_args[0][1]}), 1)

    def test_rejects(self):
        future = (date.today() + timedelta(days=5)).isoformat()
        for kw in ({'kind': 'declined'}, {'kind': 'cash_expense'}, {'ref': 'bad ref'}, {'ref': None}, {'amount': -1},
                   {'amount': True}, {'date': future}, {'source': 'sms'}, {'bank': 'HSBC'}, {'statement_ref': 'HSBC:x'},
                   {'description': 'x' * 201}):
            (err, _), p = self.run_import(self.rows(**kw))
            self.assertTrue(err, kw)
            p.assert_not_called()
        (err, _), p = self.run_import(self.rows() + self.rows())
        self.assertTrue(err)
        p.assert_not_called()

    def test_unknown_account(self):
        with mock.patch.object(supa, 'get', return_value=[]), mock.patch.object(supa, 'post') as p:
            self.assertTrue(call('import_statement_rows', {'account_id': 'X:1', 'rows': self.rows()})[0])
            p.assert_not_called()

    def test_undo_calls_rpc(self):
        with mock.patch.object(supa, 'post', return_value=3) as p:
            err, text = call('undo_statement_import', {'batch': BATCH})
        self.assertFalse(err)
        self.assertEqual(p.call_args[0], ('rpc/delete_statement_batch', {'batch': BATCH}))
        with mock.patch.object(supa, 'post') as p:
            self.assertTrue(call('undo_statement_import', {'batch': 'nope'})[0])
            p.assert_not_called()


if __name__ == '__main__':
    unittest.main()
