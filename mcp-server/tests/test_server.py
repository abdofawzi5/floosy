"""Protocol, auth, filter-safety, redaction and rule/rate tests. Made-up data; no network, no real session file.
Run: python3 -I -m unittest discover -s mcp-server/tests"""
import io, json, os, stat, subprocess, sys, tempfile, time, unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest import mock

SERVER_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SERVER_DIR))
import server, supa

SECRETS = ('fake-access-old', 'fake-refresh-old', 'fake-access-new', 'fake-refresh-new')


def call(name, args):
    r = server.call_tool(name, args)
    return r.get('isError', False), r['content'][0]['text']


class Protocol(unittest.TestCase):
    def run_server(self, msgs):
        p = subprocess.run([sys.executable, '-I', str(SERVER_DIR / 'server.py')], input='\n'.join(msgs) + '\n',
                           capture_output=True, text=True, timeout=30)
        return [json.loads(l) for l in p.stdout.splitlines()], p.stderr

    def test_round_trip_over_pipes(self):
        replies, err = self.run_server([
            json.dumps({'jsonrpc': '2.0', 'id': 1, 'method': 'initialize', 'params': {'protocolVersion': '2024-11-05'}}),
            json.dumps({'jsonrpc': '2.0', 'method': 'notifications/initialized'}),
            json.dumps({'jsonrpc': '2.0', 'id': 2, 'method': 'tools/list'}),
            # fails validation before any network call
            json.dumps({'jsonrpc': '2.0', 'id': 3, 'method': 'tools/call', 'params': {'name': 'search_transactions', 'arguments': {}}}),
            json.dumps({'jsonrpc': '2.0', 'id': 4, 'method': 'nope/nothing'}),
            'not json'])
        self.assertEqual([r['id'] for r in replies], [1, 2, 3, 4, None])  # notification got no reply
        self.assertEqual(replies[0]['result']['serverInfo']['name'], 'floosy')
        self.assertIn('search_transactions', [t['name'] for t in replies[1]['result']['tools']])
        self.assertTrue(replies[2]['result']['isError'])
        self.assertEqual(replies[3]['error']['code'], -32601)
        self.assertEqual(replies[4]['error']['code'], -32700)

    def test_bad_arguments_and_unknown_tool(self):
        self.assertTrue(call('search_transactions', {})[0])
        self.assertTrue(call('search_transactions', 'x')[0])
        self.assertTrue(call('no_such_tool', {})[0])
        self.assertEqual(server.handle({'jsonrpc': '2.0', 'id': 1, 'method': 'tools/call', 'params': {}})['error']['code'], -32602)


class Auth(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        d = Path(self.tmp.name)
        for p in (mock.patch.object(supa, 'HERE', d), mock.patch.object(supa, 'SESSION', d / 'session.json')):
            p.start(); self.addCleanup(p.stop)
        self.write_session(time.time() - 10)

    def write_session(self, exp):
        supa.SESSION.write_text(json.dumps({'access_token': 'fake-access-old', 'refresh_token': 'fake-refresh-old', 'expires_at': exp}))

    def fake(self, rest_replies):
        """http stub: auth call returns rotated tokens, REST calls pop from rest_replies (SupaError raised)."""
        log = []
        def http(method, path, body=None, token=None, params=None, headers=None):
            log.append((path, token))
            if path.startswith('/auth/'):
                return {'access_token': 'fake-access-new', 'refresh_token': 'fake-refresh-new', 'expires_in': 3600}
            r = rest_replies.pop(0)
            if isinstance(r, Exception):
                raise r
            return r
        return http, log

    def test_expired_token_refreshes_once_and_saves_rotated_token(self):
        http, log = self.fake([[{'ok': 1}]])
        with mock.patch.object(supa, 'http', http):
            self.assertEqual(supa.get('transactions'), [{'ok': 1}])
        self.assertEqual([p for p, _ in log], ['/auth/v1/token', '/rest/v1/transactions'])
        self.assertEqual(log[1][1], 'fake-access-new')
        s = json.loads(supa.SESSION.read_text())
        self.assertEqual(s['refresh_token'], 'fake-refresh-new')
        self.assertEqual(stat.S_IMODE(os.stat(supa.SESSION).st_mode), 0o600)

    def test_valid_token_does_not_refresh(self):
        self.write_session(time.time() + 3600)
        http, log = self.fake([[]])
        with mock.patch.object(supa, 'http', http):
            supa.get('transactions')
        self.assertEqual(len(log), 1)

    def test_second_401_after_refresh_surfaces_no_loop(self):
        self.write_session(time.time() + 3600)
        http, log = self.fake([supa.SupaError('no', 401), supa.SupaError('still no', 401)])
        with mock.patch.object(supa, 'http', http):
            with self.assertRaises(supa.SupaError) as cm:
                supa.get('transactions')
        self.assertEqual(cm.exception.status, 401)
        self.assertEqual([p for p, _ in log], ['/rest/v1/transactions', '/auth/v1/token', '/rest/v1/transactions'])

    def test_no_session_tells_owner_to_login(self):
        supa.SESSION.unlink()
        with self.assertRaises(supa.SupaError) as cm:
            supa.load_session()
        self.assertIn('login.py', str(cm.exception))

    def test_no_token_in_output(self):
        http, _ = self.fake([supa.SupaError('boom', 500)])
        out, err = io.StringIO(), io.StringIO()
        with mock.patch.object(supa, 'http', http), redirect_stdout(out), redirect_stderr(err):
            r = call('list_transactions', {})
        self.assertTrue(r[0])
        for s in SECRETS:
            self.assertNotIn(s, out.getvalue() + err.getvalue() + r[1])


class FilterSafety(unittest.TestCase):
    def test_search_text_cannot_alter_filter(self):
        with mock.patch.object(supa, 'get', return_value=[]) as g:
            for t in ('a,b', 'x)or(id.eq.1', 'a*b', '(z)'):
                err, _ = call('search_transactions', {'text': t})
                if not err:  # accepted: must not appear raw inside the or-filter
                    f = g.call_args[0][1]['or']
                    self.assertEqual(f.count(','), 1, t)
                    self.assertEqual(f.count('('), 1, t)
                    self.assertEqual(f.count('*'), 4, t)


class Redaction(unittest.TestCase):
    def test_self_check(self):
        server._redact_check()

    def test_review_inbox_redacts_example(self):
        rows = [{'merchant_id': 'm', 'example_sms': 'Card XXXX1234 paid 99999'}]
        with mock.patch.object(supa, 'get', return_value=rows):
            err, text = call('review_inbox', {})
        self.assertFalse(err)
        self.assertNotIn('1234', text)
        self.assertNotIn('99999', text)


class RuleAndRate(unittest.TestCase):
    def test_edit_rule_success(self):
        with mock.patch.object(supa, 'patch', return_value=[{'id': 1}]) as p:
            err, _ = call('edit_rule', {'id': 1, 'priority': 2})
        self.assertFalse(err)
        p.assert_called_once()

    def test_edit_rule_db_rejects_surfaces_error(self):
        e = supa.SupaError('Supabase refused PATCH /rest/v1/rules: 403 permission denied for table rules', 403)
        with mock.patch.object(supa, 'patch', side_effect=e):
            err, text = call('edit_rule', {'id': 1, 'priority': 2})
        self.assertTrue(err)
        self.assertIn('permission denied', text)

    def test_set_rate_patches_first_then_posts_when_missing(self):
        order = mock.Mock()
        with mock.patch.object(supa, 'patch', order.patch, create=True), mock.patch.object(supa, 'post', order.post):
            order.patch.return_value = []
            order.post.return_value = [{}]
            self.assertFalse(call('set_rate', {'month': '2026-03', 'egp_per_usd': 48})[0])
        self.assertEqual([c[0] for c in order.mock_calls], ['patch', 'post'])

    def test_set_rate_existing_row_skips_post(self):
        with mock.patch.object(supa, 'patch', return_value=[{'a': 1}]), mock.patch.object(supa, 'post') as p:
            self.assertFalse(call('set_rate', {'month': '2026-03', 'egp_per_usd': 48})[0])
            p.assert_not_called()


if __name__ == '__main__':
    unittest.main()
