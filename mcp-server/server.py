#!/usr/bin/env python3
"""Floosy MCP server: stdio, newline-delimited JSON-RPC 2.0. Named read and write tools; no raw SQL. Writes run as the owner through RLS.

Run: python3 -I mcp-server/server.py   (sign in first with login.py). Only JSON goes to stdout; logs go to stderr.
"""
import json, re, sys
from datetime import date, datetime, timedelta

sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))  # -I drops the script dir
import supa, statement_match

PROTOCOL = '2025-06-18'
KINDS = ['charge', 'refund', 'declined', 'atm', 'xfer_out', 'xfer_in', 'salary', 'card_payment', 'cash_expense']
MONTH = re.compile(r'^\d{4}-(0[1-9]|1[0-2])$')
UNSAFE = re.compile(r'[,()*%\\"\x00-\x1f]')  # PostgREST filter syntax and wildcards: rejected, never escaped
SLUG = re.compile(r'^[\w:. -]{1,80}$')  # ids such as 'CIB:1234' or 'groceries'
TX_COLS = ('id,occurred_at,bank,account_id,kind,currency,amount,amount_egp,merchant_id,category_id,month,'
           'source,description,note,tag_ids,rate_pending,subscription_link_id,subscription_link_source')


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


def _pair_cash(b):
    """cash_expense uses the 'cash' account (omitted = cash); every other kind needs a non-cash account."""
    acc = b.get('account_id')
    if b.get('kind') == 'cash_expense':
        if acc not in (None, 'cash'):
            raise ToolError("cash_expense uses account_id 'cash' (or omit it)")
        b['account_id'] = 'cash'
    elif 'kind' in b and (acc is None or acc == 'cash'):
        raise ToolError("account_id is required for this kind and cannot be 'cash'")
    elif acc == 'cash':
        raise ToolError("account 'cash' is only for kind cash_expense")


def add_manual_transaction(a):
    _no_extra(a, MANUAL_FIELDS)
    b = _manual_fields(a)
    for k in ('occurred_at', 'kind', 'amount', 'description', 'currency'):
        if k not in b:
            raise ToolError(f'{k} is required')
    _pair_cash(b)
    return supa.post('transactions', {**b, 'source': 'manual'})


def edit_manual_transaction(a):
    _no_extra(a, ['id'] + MANUAL_FIELDS)
    tid = _need(a, 'id', lambda a, n: _str(a, n, SLUG))
    b = _manual_fields(a)
    if not b:
        raise ToolError('Nothing to change')
    _pair_cash(b)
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


# ---- 142: feature flags, worth-it, monthly letters, tag date ranges ----
FLAG_KEYS = ['checkin', 'worth_it', 'letter', 'sub_watch', 'cash_check', 'fees', 'usd_view', 'trip_tags', 'heatmap',
             'left_today', 'cash_shortcut']  # same 11 keys as valid_features() in 012
UUID = re.compile(r'^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$')
LETTER_MAX = 4000


def get_flags(a):
    _no_extra(a, [])
    row = (supa.get('settings', {'select': 'features', 'limit': '1'}) or [{}])[0]
    on = row.get('features') or {}
    return {k: on.get(k) is True for k in FLAG_KEYS}


def set_flag(a):
    _no_extra(a, ['key', 'on'])
    k = a.get('key')
    if k not in FLAG_KEYS:
        raise ToolError('Bad key')
    if not isinstance(a.get('on'), bool):
        raise ToolError('on must be true or false')
    row = (supa.get('settings', {'select': 'features', 'limit': '1'}) or [None])[0]
    if row is None:
        raise ToolError('Settings not found')
    return _one(supa.patch('settings', {'features': {**(row.get('features') or {}), k: a['on']}}, {'id': 'eq.true'}), 'Settings')


def set_worth_it(a):
    _no_extra(a, ['transaction_id', 'value'])
    t = _need(a, 'transaction_id', lambda a, n: _str(a, n, SLUG))
    if 'value' not in a or not (a['value'] is None or isinstance(a['value'], bool)):
        raise ToolError('value must be true, false or null')
    return _one(supa.patch('transactions', {'worth_it': a['value']}, {'id': 'eq.' + t}), 'Transaction')


def _prev_month(m):
    y, mo = int(m[:4]), int(m[5:])
    return f'{y - 1}-12' if mo == 1 else f'{y}-{mo - 1:02d}'


def letter_inputs(a):
    """Numbers only: per-category spend for the month and the month before, biggest changes, regret totals."""
    _no_extra(a, ['month'])
    m = _need(a, 'month', _month)
    prev = _prev_month(m)
    cols = {'select': 'month,category_id,category_name,spent_egp,spent_usd,tx_count', 'limit': '500'}
    cats = supa.get('v_monthly_summary', {**cols, 'month': f'in.({m},{prev})'}) or []
    by = {mo: {r['category_id']: r for r in cats if r['month'] == mo} for mo in (m, prev)}
    num = lambda r, f: float((r or {}).get(f) or 0)
    changes = sorted(({'category_id': c, 'egp_now': num(by[m].get(c), 'spent_egp'), 'egp_before': num(by[prev].get(c), 'spent_egp')}
                      for c in set(by[m]) | set(by[prev])), key=lambda d: -abs(d['egp_now'] - d['egp_before']))
    for d in changes:
        d['egp_change'] = d['egp_now'] - d['egp_before']
    totals = supa.get('v_monthly_totals', {'select': '*', 'month': f'in.({m},{prev})'}) or []
    regret = supa.get('v_monthly_regret', {'select': 'month,category_id,regret_egp,tx_count', 'month': f'in.({m},{prev})'}) or []
    return {'month': m, 'previous_month': prev, 'totals': totals, 'biggest_changes': changes[:10],
            'regret': regret, 'regret_total_egp': sum(num(r, 'regret_egp') for r in regret if r['month'] == m)}


def store_letter(a):
    _no_extra(a, ['month', 'lang', 'body'])
    m, lang = _need(a, 'month', _month), a.get('lang')
    if lang not in ('en', 'ar'):
        raise ToolError('Bad lang: en or ar')
    body = a.get('body')
    if not isinstance(body, str) or not body.strip() or len(body) > LETTER_MAX or re.search(r'[\x00-\x08\x0b-\x1f]', body):
        raise ToolError(f'Bad body: plain text, 1 to {LETTER_MAX} chars')
    key = {'month': f'eq.{m}-01', 'lang': 'eq.' + lang}
    rows = supa.patch('monthly_letters', {'body': body.strip()}, key)  # 014 grants update on body only
    return rows or supa.post('monthly_letters', {'month': f'{m}-01', 'lang': lang, 'body': body.strip()})


def _range_dates(a, need):
    d1, d2 = _date(a, 'since'), _date(a, 'until')
    if need and (d1 is None or d2 is None):
        raise ToolError('since and until are required')
    if d1 and d2 and d1 > d2:
        raise ToolError('since must not be after until')
    return {k: v.isoformat() for k, v in (('since', d1), ('until', d2)) if v}


def add_tag_range(a):
    _no_extra(a, ['tag_id', 'since', 'until'])
    return supa.post('tag_ranges', {'tag_id': _need(a, 'tag_id', lambda a, n: _str(a, n, SLUG)), **_range_dates(a, True)})


def _range_id(a):
    return _need(a, 'id', lambda a, n: _str(a, n, UUID, 36))


def edit_tag_range(a):
    _no_extra(a, ['id', 'since', 'until'])
    rid, b = _range_id(a), _range_dates(a, False)
    if not b:
        raise ToolError('Nothing to change')
    return _one(supa.patch('tag_ranges', b, {'id': 'eq.' + rid}), 'Tag range')


def delete_tag_range(a):
    _no_extra(a, ['id'])
    return _one(supa.delete('tag_ranges', {'id': 'eq.' + _range_id(a)}), 'Tag range')


# ---- 165: bank-statement rows (contract: migration 016). The server fixes source, id, bank and batch. ----
STATEMENT_KINDS = ['charge', 'refund', 'atm', 'xfer_out', 'xfer_in', 'salary', 'card_payment']
STATEMENT_MAX_ROWS = 200
STATEMENT_REF = re.compile(r'^[A-Za-z0-9._-]{1,64}$')
STATEMENT_ROW_KEYS = ['date', 'amount', 'currency', 'kind', 'ref', 'description', 'category_override']


def _rows(a):
    rows = a.get('rows')
    if not isinstance(rows, list) or not 1 <= len(rows) <= STATEMENT_MAX_ROWS:
        raise ToolError(f'rows: a list of 1 to {STATEMENT_MAX_ROWS}')
    for r in rows:
        if not isinstance(r, dict):
            raise ToolError('Each row must be an object')
        _no_extra(r, STATEMENT_ROW_KEYS)
    return rows


def _row_core(r, n):
    """(date, amount, currency) of one row, validated; errors name the row number."""
    try:
        d = _need(r, 'date', _date)
        if d > date.today() + timedelta(days=1):
            raise ToolError('date cannot be in the future')
        if _num(r, 'amount', 0, 1e12) is None:
            raise ToolError('amount is required')
        cur = _need(r, 'currency', lambda a, k: _str(a, k, CURRENCY, 3))
    except ToolError as e:
        raise ToolError(f'Row {n + 1}: {e}') from None
    return d, r['amount'], cur


def match_statement_rows(a):
    _no_extra(a, ['account_id', 'rows', 'days'])
    acc = _need(a, 'account_id', lambda a, n: _str(a, n, SLUG))
    if acc == 'cash':
        raise ToolError('Cash has no statements')
    rows = _rows(a)
    days = 3 if a.get('days') is None else _int(a, 'days', 0, 14)
    core = [dict(zip(('date', 'amount', 'currency'), _row_core(r, n))) for n, r in enumerate(rows)]
    lo, hi = min(c['date'] for c in core) - timedelta(days=days + 1), max(c['date'] for c in core) + timedelta(days=days + 2)
    existing = supa.get('transactions', {'select': 'id,occurred_at,amount,currency', 'account_id': 'eq.' + acc, 'limit': '500', 'order': 'occurred_at.asc',
                                           'and': f'(occurred_at.gte.{lo.isoformat()},occurred_at.lt.{hi.isoformat()})'}) or []
    if len(existing) >= 500:  # a cut-off read would show existing rows as "new" and invite duplicates
        raise ToolError('Too many existing transactions in this date range to compare safely. Split the statement into shorter date ranges.')
    return statement_match.match(core, existing, days)


def import_statement_rows(a):
    _no_extra(a, ['account_id', 'rows'])
    acc = _need(a, 'account_id', lambda a, n: _str(a, n, SLUG))
    if acc == 'cash':
        raise ToolError('Cash has no statements')
    rows = _rows(a)
    acct = supa.get('accounts', {'select': 'bank', 'id': 'eq.' + acc, 'limit': '1'})
    if not acct:
        raise ToolError('Account not found')
    bank, batch, body, refs = acct[0]['bank'], str(__import__('uuid').uuid4()), [], set()
    for n, r in enumerate(rows):
        d, amount, cur = _row_core(r, n)
        try:
            kind, ref = r.get('kind'), _need(r, 'ref', lambda a, k: _str(a, k, STATEMENT_REF, 64))
            if kind not in STATEMENT_KINDS:
                raise ToolError('Bad kind')
            if ref in refs:
                raise ToolError('ref repeated in this import')
            refs.add(ref)
            row = {'occurred_at': f'{d.isoformat()}T12:00:00+02:00', 'account_id': acc, 'kind': kind, 'currency': cur,
                   'amount': amount, 'source': 'statement', 'statement_ref': f'{bank}:{ref}', 'statement_batch': batch}
            if _str(r, 'description', None, 200): row['description'] = r['description'].strip()
            if _str(r, 'category_override', SLUG): row['category_override'] = r['category_override'].strip()
        except ToolError as e:
            raise ToolError(f'Row {n + 1}: {e}') from None
        body.append(row)
    # on_conflict + ignore-duplicates: a re-imported row is skipped, so the same file twice is a no-op
    done = supa.post('transactions', body, {'on_conflict': 'statement_ref'}, 'resolution=ignore-duplicates,return=representation') or []
    return {'batch': batch, 'imported': len(done), 'skipped_duplicates': len(body) - len(done)}


def undo_statement_import(a):
    _no_extra(a, ['batch'])
    n = supa.post('rpc/delete_statement_batch', {'batch': _need(a, 'batch', lambda a, k: _str(a, k, UUID, 36))})
    return {'deleted': n}


# ---- 194: subscription links (contract: migration 021). RLS gates the owner; limits mirror the table checks. ----
LINK_CYCLES = ['Weekly', 'Monthly', 'Quarterly', 'Half-yearly', 'Yearly']
LINK_NAME = re.compile(r'^\S(?:[^\x00-\x1f\x7f]*\S)?$')  # trimmed, no control chars (021 name check)
LINK_DOMAIN = re.compile(r'^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$')
LINK_FIELDS = ['merchant_id', 'currency', 'amount', 'name', 'plan', 'cycle', 'next_renewal', 'app_domain', 'note', 'category_id']


def _link_fields(a):
    """Validated link columns that were given. An optional column given as null is cleared."""
    b = {}
    if _str(a, 'merchant_id', None, 120): b['merchant_id'] = a['merchant_id'].strip()
    if _str(a, 'currency', CURRENCY, 3): b['currency'] = a['currency']
    if _num(a, 'amount', 0, 1e11) is not None:
        if round(a['amount'], 2) != a['amount']:
            raise ToolError('Bad amount: at most 2 decimals')
        b['amount'] = a['amount']
    if 'name' in a:
        if a['name'] is None:
            raise ToolError('name cannot be null')
        b['name'] = _str(a, 'name', LINK_NAME)
    for k in ('plan', 'cycle', 'next_renewal', 'app_domain', 'note', 'category_id'):
        if k in a and a[k] is None: b[k] = None
    if _str(a, 'category_id', SLUG): b['category_id'] = a['category_id'].strip()
    if _str(a, 'plan', LINK_NAME): b['plan'] = a['plan']
    if a.get('cycle') is not None:
        if a['cycle'] not in LINK_CYCLES:
            raise ToolError('Bad cycle: one of ' + ', '.join(LINK_CYCLES))
        b['cycle'] = a['cycle']
    if _date(a, 'next_renewal'): b['next_renewal'] = a['next_renewal'].strip()
    if _str(a, 'app_domain', LINK_DOMAIN, 253): b['app_domain'] = a['app_domain']
    if a.get('note') is not None:
        if not isinstance(a['note'], str) or len(a['note']) > 500:
            raise ToolError('Bad note: at most 500 chars')
        b['note'] = a['note']
    return b


def list_subscription_links(a):
    _no_extra(a, [])
    return supa.get('subscription_links', {'select': '*', 'order': 'id'})


def set_subscription_link(a):
    """Update by id; else by (merchant_id, currency, amount); else insert. Partial index blocks PostgREST on_conflict."""
    _no_extra(a, ['id'] + LINK_FIELDS)
    lid, b = _int(a, 'id', 1, 2**53), _link_fields(a)
    if lid is not None:
        if not b:
            raise ToolError('Nothing to change')
        return _one(supa.patch('subscription_links', b, {'id': f'eq.{lid}'}), 'Subscription link')
    for k in ('currency', 'amount', 'name'):
        if k not in b:
            raise ToolError(f'{k} is required')
    if 'merchant_id' in b:
        key = {'merchant_id': 'eq.' + b['merchant_id'], 'currency': 'eq.' + b['currency'], 'amount': f"eq.{b['amount']}"}
        if supa.get('subscription_links', {**key, 'select': 'id', 'limit': '1'}):
            return _one(supa.patch('subscription_links', b, key), 'Subscription link')
    return supa.post('subscription_links', b)


def set_transaction_subscription(a):
    """Patch only the link and source 'claude'. The DB refuses a row the owner set by hand (028)."""
    _no_extra(a, ['transaction_id', 'link_id'])
    tid = _need(a, 'transaction_id', lambda a, n: _str(a, n, SLUG))
    if 'link_id' not in a:
        raise ToolError('link_id is required (null = not a subscription)')
    lid = _int(a, 'link_id', 1, 2**53)
    try:
        rows = supa.patch('transactions', {'subscription_link_id': lid, 'subscription_link_source': 'claude'}, {'id': 'eq.' + tid})
    except supa.SupaError as e:
        if 'by hand' in str(e):
            raise ToolError('Refused: the owner set this transaction\'s subscription by hand; only the owner can change it in the web app') from None
        raise
    return _one(rows, 'Transaction')


def delete_subscription_link(a):
    _no_extra(a, ['id'])
    lid = _int(a, 'id', 1, 2**53)
    if lid is None:
        raise ToolError('id is required')
    return _one(supa.delete('subscription_links', {'id': f'eq.{lid}'}), 'Subscription link')


def _obj(props=None, required=None):
    return {'type': 'object', 'properties': props or {}, 'additionalProperties': False, **({'required': required} if required else {})}


S = lambda desc, **kw: {'type': 'string', 'description': desc, **kw}
LIMIT = {'type': 'integer', 'minimum': 1, 'maximum': 500, 'description': 'Max rows (default 100)'}
MONTH_S = S('Month YYYY-MM', pattern=r'^\d{4}-(0[1-9]|1[0-2])$')
DATE_S = S('Date YYYY-MM-DD', pattern=r'^\d{4}-\d{2}-\d{2}$')
MANUAL_PROPS = {
    'occurred_at': S('ISO date or datetime, not in the future'), 'kind': {'type': 'string', 'enum': MANUAL_KINDS},
    'account_id': S('Account id; `cash` (or omit) for cash_expense'), 'currency': S('3-letter code, e.g. EGP', pattern='^[A-Z]{3}$'),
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
    'list_accounts': (_table('accounts', 'id'), 'List accounts: bank cards/accounts and Cash.', _obj()),
    'list_rates': (_table('v_month_rates', 'month.desc'), 'List the USD to EGP rate used for each month.', _obj()),
    'set_merchant_category': (set_merchant_category, 'Set the category of a merchant.' + ASK, _obj({
        'merchant_id': S('Merchant id'), 'category_id': S('Category id')}, ['merchant_id', 'category_id'])),
    'add_rule': (add_rule, 'Add a categorisation rule (case-insensitive substring; prefix re: for a regex).' + ASK, _obj({
        'pattern': S('Pattern'), 'category_id': S('Category id'), 'priority': {'type': 'integer', 'minimum': 0, 'maximum': 100000},
        'note': S('Optional note')}, ['pattern', 'category_id'])),
    'edit_rule': (edit_rule, 'Change a rule. Give only the fields to change.' + ASK, _obj({
        'id': {'type': 'integer', 'minimum': 1}, 'pattern': S('Pattern'), 'category_id': S('Category id'),
        'priority': {'type': 'integer', 'minimum': 0, 'maximum': 100000}, 'note': S('Note')}, ['id'])),
    'add_manual_transaction': (add_manual_transaction, 'Add a hand-entered transaction. cash_expense uses account_id `cash` (or omit it); '
        'every other kind needs a non-cash account. charge, refund and cash_expense need a spending category_override. A foreign-currency '
        'row without fx_rate stays rate-pending.' + ASK, _obj(MANUAL_PROPS, ['occurred_at', 'kind', 'amount', 'description', 'currency'])),
    'edit_manual_transaction': (edit_manual_transaction, 'Change a hand-entered transaction (never a bank SMS row). '
        'Give only the fields to change.' + ASK, _obj({'id': S('Transaction id'), **MANUAL_PROPS}, ['id'])),
    'tag_transaction': (tag_transaction, 'Add a tag to a transaction.' + ASK, _obj({
        'transaction_id': S('Transaction id'), 'tag_id': S('Tag id')}, ['transaction_id', 'tag_id'])),
    'untag_transaction': (untag_transaction, 'Remove a tag from a transaction.' + ASK, _obj({
        'transaction_id': S('Transaction id'), 'tag_id': S('Tag id')}, ['transaction_id', 'tag_id'])),
    'set_rate': (set_rate, 'Set the manual USD to EGP rate for a month.' + ASK, _obj({
        'month': MONTH_S, 'egp_per_usd': {'type': 'number', 'description': 'EGP per 1 USD (1 to 1000)'}}, ['month', 'egp_per_usd'])),
    'get_flags': (get_flags, 'Show which feature flags are on.', _obj()),
    'set_flag': (set_flag, 'Turn a feature flag on or off.' + ASK, _obj({
        'key': {'type': 'string', 'enum': FLAG_KEYS}, 'on': {'type': 'boolean'}}, ['key', 'on'])),
    'set_worth_it': (set_worth_it, 'Rate a transaction worth it (true), not worth it (false) or unrated (null).' + ASK, _obj({
        'transaction_id': S('Transaction id'), 'value': {'type': ['boolean', 'null']}}, ['transaction_id', 'value'])),
    'letter_inputs': (letter_inputs, 'Numbers for a monthly letter: month and previous month spend by category, '
        'biggest changes, regret totals. No SMS text.', _obj({'month': MONTH_S}, ['month'])),
    'store_letter': (store_letter, 'Save the monthly letter (plain text, max 4000 chars); replaces the same month and language.' + ASK, _obj({
        'month': MONTH_S, 'lang': {'type': 'string', 'enum': ['en', 'ar']}, 'body': S('Plain text letter', maxLength=LETTER_MAX)},
        ['month', 'lang', 'body'])),
    'add_tag_range': (add_tag_range, 'Tag every transaction dated from since to until (inclusive).' + ASK, _obj({
        'tag_id': S('Tag id'), 'since': DATE_S, 'until': DATE_S}, ['tag_id', 'since', 'until'])),
    'edit_tag_range': (edit_tag_range, 'Change the dates of a tag range. Give only the fields to change.' + ASK, _obj({
        'id': S('Range id (uuid)'), 'since': DATE_S, 'until': DATE_S}, ['id'])),
    'delete_tag_range': (delete_tag_range, 'Delete a tag range.' + ASK, _obj({'id': S('Range id (uuid)')}, ['id'])),
    'match_statement_rows': (match_statement_rows, 'Compare bank-statement rows with existing transactions of one account '
        '(same amount and currency, date within days, default 3). Each row comes back matched (with the transaction id), new, '
        'or ambiguous (candidate ids; never guessed). Reads only.', _obj({
        'account_id': S('Account id, e.g. CIB:0000'), 'days': {'type': 'integer', 'minimum': 0, 'maximum': 14},
        'rows': {'type': 'array', 'minItems': 1, 'maxItems': STATEMENT_MAX_ROWS, 'items': _obj({
            'date': DATE_S, 'amount': {'type': 'number', 'exclusiveMinimum': 0}, 'currency': S('3-letter code', pattern='^[A-Z]{3}$')},
            ['date', 'amount', 'currency'])}}, ['account_id', 'rows'])),
    'import_statement_rows': (import_statement_rows, 'Import bank-statement rows the user approved as one batch (source statement). '
        'ref is the statement reference or a line hash, unique per bank. Importing the same rows again is a no-op. '
        'Returns the batch id.' + ASK, _obj({
        'account_id': S('Account id, e.g. CIB:0000'),
        'rows': {'type': 'array', 'minItems': 1, 'maxItems': STATEMENT_MAX_ROWS, 'items': _obj({
            'date': DATE_S, 'amount': {'type': 'number', 'exclusiveMinimum': 0}, 'currency': S('3-letter code', pattern='^[A-Z]{3}$'),
            'kind': {'type': 'string', 'enum': STATEMENT_KINDS}, 'ref': S('Reference or line hash, letters, digits . _ -'),
            'description': S('Optional, max 200 chars'), 'category_override': S('Optional category id')},
            ['date', 'amount', 'currency', 'kind', 'ref'])}}, ['account_id', 'rows'])),
    'undo_statement_import': (undo_statement_import, 'Delete every row of one statement import (by batch id). Whole batch only.'
        + ASK, _obj({'batch': S('Batch id (uuid) returned by import_statement_rows')}, ['batch'])),
    'list_subscription_links': (list_subscription_links, 'List the owner\'s subscription links (name, plan, price, cycle, next renewal, logo domain), '
        'including App Store subscriptions that have no SMS charge yet.', _obj()),
    'set_subscription_link': (set_subscription_link, 'Create or update a subscription link. Give id to update that row. Without id, a row for the same '
        'merchant_id, currency and amount is updated, else a new one is made (omit merchant_id for an App Store subscription with no SMS). '
        'With id, give only the fields to change; without id, name, currency and amount are required. Null clears plan, cycle, next_renewal, app_domain, note or category_id.' + ASK, _obj({
        'id': {'type': 'integer', 'minimum': 1}, 'merchant_id': S('Existing merchant id'),
        'currency': S('3-letter code, e.g. EGP', pattern='^[A-Z]{3}$'), 'amount': {'type': 'number', 'exclusiveMinimum': 0, 'description': 'Current price'},
        'name': S('Name, 1 to 80 chars'), 'plan': {'type': ['string', 'null'], 'description': 'Plan, 1 to 80 chars'},
        'cycle': {'type': ['string', 'null'], 'enum': LINK_CYCLES + [None]}, 'next_renewal': {**DATE_S, 'type': ['string', 'null']},
        'app_domain': {'type': ['string', 'null'], 'description': 'Domain for the logo, e.g. example.com'},
        'note': {'type': ['string', 'null'], 'maxLength': 500},
        'category_id': {'type': ['string', 'null'], 'description': 'Category id of this subscription; null clears it. A transaction linked to this '
                        'subscription counts under this category in all spending.'}})),
    'set_transaction_subscription': (set_transaction_subscription, 'Set which subscription link a transaction belongs to (link_id), or null for '
        '"not a subscription". Refuses transactions whose subscription the owner set by hand. Other changes to that choice are the owner\'s, in the web app.'
        + ASK, _obj({'transaction_id': S('Transaction id'), 'link_id': {'type': ['integer', 'null'], 'minimum': 1,
        'description': 'Subscription link id, or null for not a subscription'}}, ['transaction_id', 'link_id'])),
    'delete_subscription_link': (delete_subscription_link, 'Delete a subscription link by id.' + ASK, _obj({
        'id': {'type': 'integer', 'minimum': 1}}, ['id'])),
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
