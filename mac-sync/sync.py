"""Push new CIB/HSBC SMS from this Mac into the Supabase database.

Usage:
  python3 -I sync.py            # only messages not sent before
  python3 -I sync.py --full     # resend everything (the database skips duplicates)
  python3 -I sync.py --dry-run  # parse and print counts, send nothing

Config: config.json -> {"supabase_url": "...", "publishable_key": "...", "token": "..."}
"""
import json, os, re, sys, sqlite3, datetime, urllib.request, urllib.error

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from parse import parse          # noqa: E402
from analyze import norm, body, DB, SENDERS, detect_subscriptions  # noqa: E402

STATE = os.path.join(HERE, '.sync_state.json')
CHUNK = 1500

CATEGORIES = [  # id, name (as used in categories.json), type
    ('subscriptions', 'Subscriptions & apps', 'expense'),
    ('dev_tools', 'Dev & AI tools', 'expense'),
    ('transport', 'Ride-hailing & transport', 'expense'),
    ('fuel', 'Fuel', 'expense'),
    ('bills', 'Bills & telecom', 'expense'),
    ('fawry', 'Fawry payments (mixed)', 'expense'),
    ('installments', 'Installments & BNPL', 'installment'),
    ('food', 'Food delivery & restaurants', 'expense'),
    ('groceries', 'Groceries & markets', 'expense'),
    ('shopping', 'Shopping', 'expense'),
    ('health', 'Health & pharmacy', 'expense'),
    ('travel', 'Travel & hotels', 'expense'),
    ('entertainment', 'Entertainment & outings', 'expense'),
    ('government', 'Government & fees', 'expense'),
    ('education', 'Education', 'expense'),
    ('home', 'Home & family', 'expense'),
    ('personal_care', 'Personal care', 'expense'),
    ('gifts', 'Gifts & donations', 'expense'),
    ('uncategorised', 'Uncategorised', 'expense'),
    ('cash', 'Cash withdrawals', 'cash'),
    ('transfer_out', 'Transfers out', 'transfer'),
    ('transfer_in', 'Transfers in', 'income'),
    ('salary', 'Salary', 'income'),
    ('card_repayment', 'Credit card repayments', 'transfer'),
]


def seed():
    name_to_id = {n: i for i, n, _ in CATEGORIES}
    rules = json.load(open(os.path.join(HERE, 'categories.json')))['rules']
    rows, prio = [], 10
    for cat_name, pats in rules:
        for p in pats:
            rows.append([prio, p, name_to_id[cat_name], 'starter rule'])
            prio += 10
    return {'categories': [[i, n, t, ''] for i, n, t in CATEGORIES], 'rules': rows}


def redact(sender, text):
    if not text:
        return text
    if 'OTP' in sender.upper() or 'OTP' in text or 'Activation Code' in text or 'الرقم السري' in text:
        text = re.sub(r'\b\d{4,8}\b(?=\s*$)', '******', text.strip())
        text = re.sub(r'(OTP:?\s*|Code is\s*)\d+', r'\1******', text)
    return text


ACCOUNT_TYPE = {'charge': 'credit card', 'refund': 'credit card', 'declined': 'credit card',
                'atm': 'debit card', 'xfer_out': 'account', 'xfer_in': 'account', 'salary': 'account'}


def load(since_rowid):
    db = sqlite3.connect(f'file:{DB}?mode=ro', uri=True)
    q = """select m.ROWID, m.guid, h.id, m.date/1000000000+978307200, m.text, m.attributedBody
           from message m join handle h on m.handle_id=h.ROWID
           where m.ROWID > ? and (""" + ' or '.join('h.id like ?' for _ in SENDERS) + ') order by m.date'
    return db.execute(q, (since_rowid, *SENDERS)).fetchall()


def build(rows):
    sms, tx, accounts = [], [], {}
    for rowid, guid, sender, ts, text, ab in rows:
        text = text or body(ab) or ''
        dt = datetime.datetime.fromtimestamp(ts).astimezone().isoformat(timespec='seconds')
        bank = 'HSBC' if 'HSBC' in sender.upper() else 'CIB'
        r = parse({'s': sender, 't': ts, 'x': text})
        sms.append({'sms_id': guid, 'datetime': dt, 'sender': sender, 'text': redact(sender, text), 'parsed': bool(r)})
        if not r:
            continue
        mid = norm(r['merchant']) if r['merchant'] else ''
        if r['kind'] == 'atm':
            mid = 'ATM · ' + mid
        acct = f"{bank}:{r['card']}" if r['card'] else f'{bank}:main'
        accounts.setdefault(acct, {'account_id': acct, 'bank': bank, 'type': ACCOUNT_TYPE.get(r['kind'], '')})
        tx.append({'tx_id': guid, 'datetime': dt, 'bank': bank, 'account_id': acct, 'kind': r['kind'],
                   'currency': r['cur'], 'amount': r['amt'], 'merchant_id': mid, 'date': r['date'], 'ts': ts})
    return sms, tx, list(accounts.values())


def rpc(cfg, fn, args):
    req = urllib.request.Request(f"{cfg['supabase_url']}/rest/v1/rpc/{fn}",
                                 data=json.dumps(args, ensure_ascii=False).encode(), method='POST',
                                 headers={'Content-Type': 'application/json', 'apikey': cfg['publishable_key']})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        raise SystemExit(f'Supabase refused {fn}: {e.code} {e.read().decode()[:500]}')


def subscriptions(cfg):
    """Detect recurring charges from ALL local SMS, using the categories stored in the database."""
    cats = {m['merchant_id']: m['category_id'] for m in rpc(cfg, 'merchant_categories', {'token': cfg['token']})}
    names = {i: n for i, n, _ in CATEGORIES}
    _, tx, _ = build(load(0))
    recs = [dict(kind=t['kind'], m=t['merchant_id'], cur=t['currency'], amt=t['amount'], date=t['date'], ts=t['ts'],
                 card=t['account_id'].split(':')[1], acct=t['account_id'],
                 cat=names.get(cats.get(t['merchant_id'], 'uncategorised'), 'Uncategorised')) for t in tx]
    out = []
    for s in detect_subscriptions(recs):
        out.append({'id': s['name'], 'merchant_id': s['merchant'], 'cycle': s['period'], 'per_cycle': s['per_cycle'],
                    'currency': s['cur'], 'amount': s['amt'], 'monthly_cost': round(s['monthly'], 2),
                    'account_id': s['account'], 'first_charge': s['first'], 'last_charge': s['last'],
                    'next_renewal': s['next'], 'status': s['status'], 'charges': s['count'],
                    'previous_price': s['first_amt'] if s['change'] else ''})
    return out


def main():
    full, dry = '--full' in sys.argv, '--dry-run' in sys.argv
    state = {} if full or not os.path.exists(STATE) else json.load(open(STATE))
    rows = load(state.get('last_rowid', 0))
    sms, tx, accounts = build(rows)
    print(f'{len(sms)} new bank SMS, {len(tx)} transactions, {len(accounts)} accounts')
    if dry or not rows:
        return
    cfg = json.load(open(os.path.join(HERE, 'config.json')))
    for i in range(0, len(sms), CHUNK):
        ids = {s['sms_id'] for s in sms[i:i + CHUNK]}
        part = {'token': cfg['token'], 'sms': sms[i:i + CHUNK], 'accounts': accounts if i == 0 else [],
                'tx': [{k: v for k, v in t.items() if k not in ('date', 'ts')} for t in tx if t['tx_id'] in ids]}
        if i == 0:
            part['seed'] = seed()
        res = rpc(cfg, 'ingest', {'p': part})
        print(f"  chunk {i // CHUNK + 1}: +{res['sms_added']} SMS, +{res['tx_added']} transactions, +{res['merchants_added']} merchants")
    subs = subscriptions(cfg)
    rpc(cfg, 'ingest', {'p': {'token': cfg['token'], 'subscriptions': subs}})
    print(f'  {len(subs)} recurring charges updated')
    json.dump({'last_rowid': max(r[0] for r in rows), 'synced_at': datetime.datetime.now().isoformat()}, open(STATE, 'w'))
    print('Done.')


if __name__ == '__main__':
    main()
