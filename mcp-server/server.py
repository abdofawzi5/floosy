#!/usr/bin/env python3
"""Floosy MCP server: stdio, newline-delimited JSON-RPC 2.0. Named read and write tools; no raw SQL. Writes run as the owner through RLS.

Run: python3 -I mcp-server/server.py   (sign in first with login.py). Only JSON goes to stdout; logs go to stderr.
"""
import json, re, sys
from datetime import date, datetime, timedelta

sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))  # -I drops the script dir
import supa

PROTOCOL = '2025-06-18'
KINDS = ['charge', 'refund', 'declined', 'atm', 'xfer_out', 'xfer_in', 'salary', 'card_payment', 'cash_expense']
MONTH = re.compile(r'^\d{4}-(0[1-9]|1[0-2])$')
UNSAFE = re.compile(r'[,()*%\\"\x00-\x1f]')  # PostgREST filter syntax and wildcards: rejected, never escaped
SLUG = re.compile(r'^[\w:. -]{1,80}$')  # ids such as 'CIB:1234' or 'groceries'
TX_COLS = ('id,occurred_at,bank,account_id,kind,currency,amount,amount_egp,merchant_id,category_id,month,'
           'source,description,note,tag_ids,rate_pending')


class ToolError(Exception):
    pass


# ---- validation: every value is checked here before it reaches PostgREST ----
def _str(a, name, pattern=None, maxlen=80):
    v = a.get(name)
    if v is None:
        return None
    if not isinstance(v, str) or not v.strip() or len(v) > maxlen or (pattern and not pattern.match(v)):
        raise ToolError(f'Bad {name}')
    return v.strip()


def _month(a, name):
    v = _str(a, name, MONTH, 7)
    return v


def _date(a, name):
    v = _str(a, name, None, 10)
    if v is None:
        return None
    try:
        if not re.match(r'^\d{4}-\d{2}-\d{2}$', v):
            raise ValueError
        return date.fromisoformat(v)
    except ValueError:
        raise ToolError(f'Bad {name}: use YYYY-MM-DD') from None


def _limit(a, default=100):
    v = a.get('limit', default)
    if isinstance(v, bool) or not isinstance(v, int) or not 1 <= v <= 500:
        raise ToolError('Bad limit: 1 to 500')
    return str(v)


def _no_extra(a, allowed):
    extra = set(a) - set(allowed)
    if extra:
        raise ToolError(f'Unknown argument: {sorted(extra)[0][:40]}')


def _text(a, name):
    v = _str(a, name, None, 100)
    if v is not None and UNSAFE.search(v):
        raise ToolError(f'Bad {name}: no commas, brackets, quotes, * or %')
    return v


# ---- redaction (pure) ----
def redact_sms(text):
    """Mask card/account fragments and every digit run of 3+ digits as '#'."""
    if not isinstance(text, str):
        return text
    text = re.sub(r'(?i)\b(?:card|account|acct|a/c)?\s*(?:ending|no\.?|number)?\s*[x*•]{2,}\s*\d*', ' [card] ', text)
    return re.sub(r'\d{3,}', '#', text)


def _redact_check():
    assert '1234' not in redact_sms('Card XXXX1234 used') and '[card]' in redact_sms('Card XXXX1234 used')
    assert redact_sms('paid 12345 and 99') == 'paid # and 99'
    assert redact_sms('Ref 007 / 12') == 'Ref # / 12'
    assert redact_sms(None) is None


# ---- tools ----
def list_transactions(a):
    _no_extra(a, ['month', 'account', 'category', 'kind', 'limit'])
    p = {'select': TX_COLS, 'order': 'occurred_at.desc', 'limit': _limit(a)}
    if _month(a, 'month'): p['month'] = 'eq.' + a['month'].strip()
    if _str(a, 'account', SLUG): p['account_id'] = 'eq.' + a['account'].strip()
    if _str(a, 'category', SLUG): p['category_id'] = 'eq.' + a['category'].strip()
    if a.get('kind') is not None:
        if a['kind'] not in KINDS:
            raise ToolError('Bad kind')
        p['kind'] = 'eq.' + a['kind']
    return supa.get('v_transactions', p)


def search_transactions(a):
    _no_extra(a, ['text', 'from', 'to', 'limit'])
    p = {'select': TX_COLS, 'order': 'occurred_at.desc', 'limit': _limit(a)}
    t, d1, d2 = _text(a, 'text'), _date(a, 'from'), _date(a, 'to')
    if t is None and d1 is None and d2 is None:
        raise ToolError('Give text or a date range')
    if t:
        p['or'] = f'(merchant_id.ilike.*{t}*,description.ilike.*{t}*)'
    conds = []
    if d1: conds.append(f'occurred_at.gte.{d1.isoformat()}')
    if d2: conds.append(f'occurred_at.lt.{(d2 + timedelta(days=1)).isoformat()}')
    if conds:
        p['and'] = f'({",".join(conds)})'
    return supa.get('v_transactions', p)


def month_totals(a):
    _no_extra(a, ['month', 'from_month', 'to_month'])
    m, f, t = _month(a, 'month'), _month(a, 'from_month'), _month(a, 'to_month')
    if m and (f or t):
        raise ToolError('Give month or from_month/to_month, not both')
    f, t = (m, m) if m else (f, t)
    p = {'order': 'month.desc'}
    if f or t:
        p['and'] = '(' + ','.join(c for c in (f and f'month.gte.{f}', t and f'month.lte.{t}') if c) + ')'
    return {'totals': supa.get('v_monthly_totals', {'select': '*', **p}),
            'by_category': supa.get('v_monthly_summary', {'select': '*', **p, 'limit': '500'})}


def review_inbox(a):
    _no_extra(a, ['limit'])
    rows = supa.get('v_review', {'select': '*', 'limit': _limit(a, 50)}) or []
    return [{**r, 'example_sms': redact_sms(r.get('example_sms'))} for r in rows]


def _table(name, order):
    def run(a):
        _no_extra(a, [])
        return supa.get(name, {'select': '*', 'order': order})
    return run


# ---- write tools: validated here, then RLS and constraints decide. Descriptions tell Claude to ask first. ----
ASK = ' Changes data: ask the user before calling.'
MANUAL_KINDS = ['charge', 'refund', 'cash_expense', 'atm', 'xfer_out', 'xfer_in', 'salary', 'card_payment']
CURRENCY = re.compile(r'^[A-Z]{3}$')
# the exact columns 011 grants for insert/update on a manual row (never id, source, bank, or SMS-only columns)
MANUAL_FIELDS = ['occurred_at', 'kind', 'account_id', 'currency', 'amount', 'description', 'merchant_id',
                 'category_override', 'note', 'fx_rate']


def _need(a, name, fn=_text):
    v = fn(a, name)
    if v is None:
        raise ToolError(f'{name} is required')
    return v


def _num(a, name, lo, hi):
    v = a.get(name)
    if v is None:
        return None
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not lo < v <= hi:
        raise ToolError(f'Bad {name}: more than {lo} and at most {hi}')
    return v


def _int(a, name, lo, hi):
    v = a.get(name)
    if v is None:
        return None
    if isinstance(v, bool) or not isinstance(v, int) or not lo <= v <= hi:
        raise ToolError(f'Bad {name}: {lo} to {hi}')
    return v


def _one(rows, what):
    if not rows:
        raise ToolError(f'{what} not found, or not allowed to change')
    return rows


def set_merchant_category(a):
    _no_extra(a, ['merchant_id', 'category_id'])
    m, c = _need(a, 'merchant_id', lambda a, n: _str(a, n, None, 120)), _need(a, 'category_id', lambda a, n: _str(a, n, SLUG))
    return _one(supa.patch('merchants', {'category_id': c}, {'id': 'eq.' + m}), 'Merchant')


def add_rule(a):
    _no_extra(a, ['pattern', 'category_id', 'priority', 'note'])
    body = {'pattern': _need(a, 'pattern', lambda a, n: _str(a, n, None, 200)),
            'category_id': _need(a, 'category_id', lambda a, n: _str(a, n, SLUG))}
    if _int(a, 'priority', 0, 100000) is not None: body['priority'] = a['priority']
    if _str(a, 'note', None, 200): body['note'] = a['note'].strip()
    return supa.post('rules', body)


def edit_rule(a):
    _no_extra(a, ['id', 'pattern', 'category_id', 'priority', 'note'])
    rid = _int(a, 'id', 1, 2**53)
    if rid is None:
        raise ToolError('id is required')
    body = {}
    if _str(a, 'pattern', None, 200): body['pattern'] = a['pattern'].strip()
    if _str(a, 'category_id', SLUG): body['category_id'] = a['category_id'].strip()
    if _int(a, 'priority', 0, 100000) is not None: body['priority'] = a['priority']
    if _str(a, 'note', None, 200): body['note'] = a['note'].strip()
    if not body:
        raise ToolError('Nothing to change')
    return _one(supa.patch('rules', body, {'id': f'eq.{rid}'}), 'Rule')


def _manual_fields(a):
    """Validated manual-row columns that were given. Rate given means fx_source 'manual'."""
    b = {}
    d = _str(a, 'occurred_at', None, 40)
    if d is not None:
        try:
            if datetime.fromisoformat(d.replace('Z', '+00:00')).date() > date.today() + timedelta(days=1):
                raise ToolError('occurred_at cannot be in the future')
        except ValueError:
            raise ToolError('Bad occurred_at: use ISO date or datetime') from None
        b['occurred_at'] = d
    if a.get('kind') is not None:
        if a['kind'] not in MANUAL_KINDS:
            raise ToolError('Bad kind')
        b['kind'] = a['kind']
    for k in ('account_id', 'category_override'):
        if _str(a, k, SLUG): b[k] = a[k].strip()
    if _str(a, 'merchant_id', None, 120): b['merchant_id'] = a['merchant_id'].strip()
    cur = _str(a, 'currency', CURRENCY, 3)
    if cur: b['currency'] = cur
    if _num(a, 'amount', 0, 1e12) is not None: b['amount'] = a['amount']
    if _str(a, 'description', None, 200): b['description'] = a['description'].strip()
    if _str(a, 'note', None, 200): b['note'] = a['note'].strip()
    if _num(a, 'fx_rate', 0, 1e9) is not None:
        b['fx_rate'], b['fx_source'] = a['fx_rate'], 'manual'
    return b


def add_manual_transaction(a):
    _no_extra(a, MANUAL_FIELDS)
    b = _manual_fields(a)
    for k in ('occurred_at', 'kind', 'amount', 'description', 'currency'):
        if k not in b:
            raise ToolError(f'{k} is required')
    if (b['kind'] == 'cash_expense') == ('account_id' in b):
        raise ToolError('cash_expense has no account_id; every other kind needs one')
    return supa.post('transactions', {**b, 'source': 'manual'})


def edit_manual_transaction(a):
    _no_extra(a, ['id'] + MANUAL_FIELDS)
    tid = _need(a, 'id', lambda a, n: _str(a, n, SLUG))
    b = _manual_fields(a)
    if not b:
        raise ToolError('Nothing to change')
    return _one(supa.patch('transactions', b, {'id': 'eq.' + tid, 'source': 'eq.manual'}), 'Manual transaction')


def _tag_ids(a):
    _no_extra(a, ['transaction_id', 'tag_id'])
    return (_need(a, 'transaction_id', lambda a, n: _str(a, n, SLUG)), _need(a, 'tag_id', lambda a, n: _str(a, n, SLUG)))


def tag_transaction(a):
    t, g = _tag_ids(a)
    return supa.post('transaction_tags', {'transaction_id': t, 'tag_id': g})


def untag_transaction(a):
    t, g = _tag_ids(a)
    return _one(supa.delete('transaction_tags', {'transaction_id': 'eq.' + t, 'tag_id': 'eq.' + g}), 'Tag link')


def set_rate(a):
    _no_extra(a, ['month', 'egp_per_usd'])
    m, r = _need(a, 'month', _month), _num(a, 'egp_per_usd', 1, 1000)  # same USD bounds as set_fx_rates
    if r is None:
        raise ToolError('egp_per_usd is required')
    key = {'currency': 'eq.USD', 'month': f'eq.{m}-01'}
    rows = supa.patch('fx_rates', {'egp_per_unit': r, 'source': 'manual'}, key)
    return rows or supa.post('fx_rates', {'currency': 'USD', 'month': f'{m}-01', 'egp_per_unit': r, 'source': 'manual'})


def _obj(props=None, required=None):
    return {'type': 'object', 'properties': props or {}, 'additionalProperties': False, **({'required': required} if required else {})}


S = lambda desc, **kw: {'type': 'string', 'description': desc, **kw}
LIMIT = {'type': 'integer', 'minimum': 1, 'maximum': 500, 'description': 'Max rows (default 100)'}
MONTH_S = S('Month YYYY-MM', pattern=r'^\d{4}-(0[1-9]|1[0-2])$')
DATE_S = S('Date YYYY-MM-DD', pattern=r'^\d{4}-\d{2}-\d{2}$')
MANUAL_PROPS = {
    'occurred_at': S('ISO date or datetime, not in the future'), 'kind': {'type': 'string', 'enum': MANUAL_KINDS},
    'account_id': S('Account id; omit for cash_expense'), 'currency': S('3-letter code, e.g. EGP', pattern='^[A-Z]{3}$'),
    'amount': {'type': 'number', 'exclusiveMinimum': 0}, 'description': S('Where / what, max 200 chars'),
    'merchant_id': S('Existing merchant id'), 'category_override': S('Category id'), 'note': S('Note'),
    'fx_rate': {'type': 'number', 'exclusiveMinimum': 0, 'description': 'EGP per 1 unit of currency (manual)'}}

TOOLS = {
    'list_transactions': (list_transactions, 'List transactions, newest first, with optional filters.', _obj({
        'month': MONTH_S, 'account': S('Account id, e.g. CIB:0000'), 'category': S('Category id'),
        'kind': {'type': 'string', 'enum': KINDS}, 'limit': LIMIT})),
    'search_transactions': (search_transactions, 'Search merchant or description text and/or a date range.', _obj({
        'text': S('Text in merchant or description'), 'from': DATE_S, 'to': DATE_S, 'limit': LIMIT})),
    'month_totals': (month_totals, 'Monthly totals and per-category spend for one month or a month range.', _obj({
        'month': MONTH_S, 'from_month': MONTH_S, 'to_month': MONTH_S})),
    'review_inbox': (review_inbox, 'Merchants still uncategorised, biggest first; SMS example is redacted.', _obj({'limit': LIMIT})),
    'list_categories': (_table('categories', 'id'), 'List categories.', _obj()),
    'list_tags': (_table('tags', 'name'), 'List tags.', _obj()),
    'list_rules': (_table('rules', 'priority'), 'List categorisation rules by priority.', _obj()),
    'list_accounts': (_table('accounts', 'id'), 'List bank accounts and cards.', _obj()),
    'list_rates': (_table('v_month_rates', 'month.desc'), 'List the USD to EGP rate used for each month.', _obj()),
    'set_merchant_category': (set_merchant_category, 'Set the category of a merchant.' + ASK, _obj({
        'merchant_id': S('Merchant id'), 'category_id': S('Category id')}, ['merchant_id', 'category_id'])),
    'add_rule': (add_rule, 'Add a categorisation rule (case-insensitive substring; prefix re: for a regex).' + ASK, _obj({
        'pattern': S('Pattern'), 'category_id': S('Category id'), 'priority': {'type': 'integer', 'minimum': 0, 'maximum': 100000},
        'note': S('Optional note')}, ['pattern', 'category_id'])),
    'edit_rule': (edit_rule, 'Change a rule. Give only the fields to change.' + ASK, _obj({
        'id': {'type': 'integer', 'minimum': 1}, 'pattern': S('Pattern'), 'category_id': S('Category id'),
        'priority': {'type': 'integer', 'minimum': 0, 'maximum': 100000}, 'note': S('Note')}, ['id'])),
    'add_manual_transaction': (add_manual_transaction, 'Add a hand-entered transaction. cash_expense needs no account_id; '
        'every other kind needs one. charge, refund and cash_expense need a spending category_override. A foreign-currency '
        'row without fx_rate stays rate-pending.' + ASK, _obj(MANUAL_PROPS, ['occurred_at', 'kind', 'amount', 'description', 'currency'])),
    'edit_manual_transaction': (edit_manual_transaction, 'Change a hand-entered transaction (never a bank SMS row). '
        'Give only the fields to change.' + ASK, _obj({'id': S('Transaction id'), **MANUAL_PROPS}, ['id'])),
    'tag_transaction': (tag_transaction, 'Add a tag to a transaction.' + ASK, _obj({
        'transaction_id': S('Transaction id'), 'tag_id': S('Tag id')}, ['transaction_id', 'tag_id'])),
    'untag_transaction': (untag_transaction, 'Remove a tag from a transaction.' + ASK, _obj({
        'transaction_id': S('Transaction id'), 'tag_id': S('Tag id')}, ['transaction_id', 'tag_id'])),
    'set_rate': (set_rate, 'Set the manual USD to EGP rate for a month.' + ASK, _obj({
        'month': MONTH_S, 'egp_per_usd': {'type': 'number', 'description': 'EGP per 1 USD (1 to 1000)'}}, ['month', 'egp_per_usd'])),
}


# ---- protocol ----
def call_tool(name, args):
    if name not in TOOLS:
        return {'content': [{'type': 'text', 'text': 'Unknown tool'}], 'isError': True}
    try:
        if not isinstance(args, dict):
            raise ToolError('arguments must be an object')
        out = TOOLS[name][0](args)
        return {'content': [{'type': 'text', 'text': json.dumps(out, ensure_ascii=False, default=str)}]}
    except (ToolError, supa.SupaError) as e:
        msg = str(e)[:300]
    except Exception as e:  # never crash the server on a tool
        print(f'tool {name} failed: {type(e).__name__}', file=sys.stderr)
        msg = 'Tool failed'
    return {'content': [{'type': 'text', 'text': msg}], 'isError': True}


def handle(msg):
    """One JSON-RPC message in, reply dict (or None for notifications) out."""
    if not isinstance(msg, dict) or not isinstance(msg.get('method'), str):
        return {'jsonrpc': '2.0', 'id': msg.get('id') if isinstance(msg, dict) else None,
                'error': {'code': -32600, 'message': 'Invalid request'}}
    method, rid, params = msg['method'], msg.get('id'), msg.get('params') or {}
    if 'id' not in msg:
        return None  # notifications (e.g. notifications/initialized) get no reply
    ok = lambda r: {'jsonrpc': '2.0', 'id': rid, 'result': r}
    if method == 'initialize':
        v = params.get('protocolVersion') if isinstance(params, dict) else None
        return ok({'protocolVersion': v if isinstance(v, str) else PROTOCOL, 'capabilities': {'tools': {}},
                   'serverInfo': {'name': 'floosy', 'version': '0.1.0'}})
    if method == 'ping':
        return ok({})
    if method == 'tools/list':
        return ok({'tools': [{'name': n, 'description': d, 'inputSchema': s} for n, (_, d, s) in TOOLS.items()]})
    if method == 'tools/call':
        if not isinstance(params, dict) or not isinstance(params.get('name'), str):
            return {'jsonrpc': '2.0', 'id': rid, 'error': {'code': -32602, 'message': 'Invalid params'}}
        return ok(call_tool(params['name'], params.get('arguments') or {}))
    return {'jsonrpc': '2.0', 'id': rid, 'error': {'code': -32601, 'message': 'Method not found'}}


def main():
    sys.stdin.reconfigure(errors='replace')
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            reply = handle(json.loads(line))
        except ValueError:
            reply = {'jsonrpc': '2.0', 'id': None, 'error': {'code': -32700, 'message': 'Parse error'}}
        except Exception as e:
            print(f'internal error: {type(e).__name__}', file=sys.stderr)
            reply = {'jsonrpc': '2.0', 'id': None, 'error': {'code': -32603, 'message': 'Internal error'}}
        if reply is not None:
            sys.stdout.write(json.dumps(reply, ensure_ascii=False) + '\n')
            sys.stdout.flush()


if __name__ == '__main__':
    if '--check' in sys.argv:
        _redact_check()
        print('redaction OK')
    else:
        main()
