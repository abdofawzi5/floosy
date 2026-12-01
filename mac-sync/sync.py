"""Push new CIB/HSBC SMS from this Mac into the Supabase database.

Usage:
  python3 -I sync.py            # only messages not sent before
  python3 -I sync.py --full     # resend everything (the database skips duplicates)
  python3 -I sync.py --dry-run  # parse and print counts, send nothing

Config: config.json -> {"supabase_url": "...", "publishable_key": "...", "token": "..."}
"""
import base64, json, os, re, sys, sqlite3, datetime, time, http.client, urllib.request, urllib.parse, urllib.error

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
                   'currency': r['cur'], 'amount': r['amt'], 'merchant_id': mid, 'fee_egp': r.get('fee_egp'), 'date': r['date'], 'ts': ts})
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


FX_URLS = ('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@{day}/v1/currencies/{cur}.json',
           'https://{day}.currency-api.pages.dev/v1/currencies/{cur}.json')
FX_CHUNK = 1000  # set_fx_rates takes at most 1000 items
FX_FIRST_DAY = '2024-03-02'  # the rate API has nothing earlier
LOGO_BUDGET = 60  # seconds for the whole logo fetch loop
FX_BUDGET = 60  # seconds for the whole FX step; the rest waits for the next sync


class FxDown(Exception):
    """Both rate URLs failed with a network error."""


class HttpsOnlyRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith('https://'):
            raise urllib.error.URLError('refused redirect to non-https')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


urllib.request.install_opener(urllib.request.build_opener(HttpsOnlyRedirect))


def rate_from_reply(obj, cur):
    """EGP per 1 unit of `cur` from an API reply, or None if missing or implausible."""
    try:
        v = obj[cur.lower()]['egp']
    except (KeyError, TypeError):
        return None
    if not isinstance(v, (int, float)) or isinstance(v, bool):
        return None
    lo, hi = (1, 1000) if cur == 'USD' else (0.001, 10000)  # same bounds as set_fx_rates
    return v if lo <= v <= hi else None


def fetch_rate(cur, day):
    """Try the CDN, then the mirror. The URL holds only the date and currency. Raises FxDown if both are unreachable."""
    down = 0
    for url in FX_URLS:
        req = urllib.request.Request(url.format(day=day, cur=cur.lower()), headers={'User-Agent': 'Mozilla/5.0'})
        try:
            with urllib.request.urlopen(req, timeout=10) as r:
                v = rate_from_reply(json.loads(r.read().decode()), cur)
        except (OSError, ValueError, http.client.HTTPException) as e:  # URLError, HTTPError, timeout, bad JSON
            down += isinstance(e, OSError) and not isinstance(e, urllib.error.HTTPError)
            continue
        if v is not None:
            return v
    if down == len(FX_URLS):
        raise FxDown
    return None


def fx_rpc(cfg, fn, args):
    """Like rpc(), but returns (status, data) and never raises: rates must not break the SMS sync."""
    req = urllib.request.Request(f"{cfg['supabase_url']}/rest/v1/rpc/{fn}", data=json.dumps(args).encode(),
                                 method='POST', headers={'Content-Type': 'application/json', 'apikey': cfg['publishable_key']})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return 200, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, None
    except (OSError, ValueError):
        return 0, None


def fill_rates(cfg):
    """Fetch FX rates the database asks for (any foreign currency) and send them back."""
    status, pending = fx_rpc(cfg, 'pending_fx_dates', {'token': cfg['token']})
    if status == 404:  # migration 007 not applied yet
        print('  FX rates: pending_fx_dates not available yet, skipped')
        return
    if status != 200 or not isinstance(pending, list):
        print(f'  FX rates: could not list pending dates (status {status}), skipped')
        return
    rates, bad, early = [], 0, 0
    deadline = time.monotonic() + FX_BUDGET
    for p in pending:
        if not (isinstance(p, dict) and re.fullmatch(r'[A-Z]{3}', str(p.get('currency'))) and p['currency'] != 'EGP'
                and re.fullmatch(r'\d{4}-\d{2}-\d{2}', str(p.get('day')))):
            bad += 1
            continue
        if p['day'] < FX_FIRST_DAY:
            early += 1
            continue
        if time.monotonic() > deadline:
            print('  FX rates: time budget used, rest waits for next sync')
            break
        try:
            v = fetch_rate(p['currency'], p['day'])
        except FxDown:
            print('  FX rates: rate API unreachable, rest waits for next sync')
            break
        if v is not None:
            rates.append({'currency': p['currency'], 'day': p['day'], 'egp_per_unit': v})
    for i in range(0, len(rates), FX_CHUNK):
        status, _ = fx_rpc(cfg, 'set_fx_rates', {'p': {'token': cfg['token'], 'rates': rates[i:i + FX_CHUNK]}})
        if status != 200:
            print(f'  FX rates: saving failed (status {status}), will retry next sync')
            return
    print(f'  FX rates: {len(rates)} of {len(pending)} pending dates filled' + (f', {bad} malformed rows skipped' if bad else '')
          + (f', {early} dates need a rate by hand' if early else ''))


def fill_rates_safe(cfg):
    # Broad catch on purpose: rates are optional and must never fail the SMS sync (HTTPException, json, timeout...).
    try:
        fill_rates(cfg)
    except Exception as e:
        print(f'  FX rates: failed ({type(e).__name__}), will retry next sync')


# Tried in order; the first usable image wins. Google covers domains where DuckDuckGo is empty or too big.
LOGO_URLS = ('https://icons.duckduckgo.com/ip3/{domain}.ico',
             'https://www.google.com/s2/favicons?domain={domain}&sz=64')
LOGO_MAX = 20480  # the DB cap is 28,000 chars of base64 (migrations 010/022); do not raise without a migration
DOMAIN_RE = r'([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}'  # same as merchants_app_domain_check (010)


def valid_domain(d):
    return isinstance(d, str) and len(d) <= 253 and re.fullmatch(DOMAIN_RE, d) is not None


def sniff_mime(b):
    """Image MIME from magic bytes only (never Content-Type), or None. SVG/HTML/empty -> None."""
    if b[:8] == b'\x89PNG\r\n\x1a\n':
        return 'png'
    if b[:4] == b'\x00\x00\x01\x00':
        return 'x-icon'
    if b[:6] in (b'GIF87a', b'GIF89a'):
        return 'gif'
    if b[:3] == b'\xff\xd8\xff':
        return 'jpeg'
    if b[:4] == b'RIFF' and b[8:12] == b'WEBP':
        return 'webp'
    return None


def logo_data_uri(b):
    """data: URI for image bytes, or None if empty, oversize or not a known image."""
    mime = sniff_mime(b) if 0 < len(b) <= LOGO_MAX else None
    return f'data:image/{mime};base64,{base64.b64encode(b).decode()}' if mime else None


def fetch_logo(domain):
    # Privacy: only the domain leaves this Mac, over HTTPS, with a generic User-Agent (no name, email or token).
    for url in LOGO_URLS:
        req = urllib.request.Request(url.format(domain=urllib.parse.quote(domain, safe='')),
                                     headers={'User-Agent': 'Mozilla/5.0'})
        try:
            with urllib.request.urlopen(req, timeout=10) as r:
                logo = logo_data_uri(r.read(LOGO_MAX + 1)) if r.status == 200 else None
        except (OSError, ValueError, http.client.HTTPException):
            logo = None
        if logo:
            return logo
    return None


# (todo RPC, save RPC, id key, id type, label): merchant logos (010), subscription link logos (022).
LOGO_KINDS = (('merchant_logo_todo', 'set_merchant_logos', 'merchant_id', str, 'Logos'),
              ('link_logo_todo', 'set_link_logos', 'link_id', int, 'Link logos'))


def fill_logos(cfg, kind=LOGO_KINDS[0]):
    """Fetch icons for rows with a domain and no logo; misses are sent as null so they wait 30 days."""
    todo_fn, set_fn, id_key, id_type, label = kind
    status, todo = fx_rpc(cfg, todo_fn, {'token': cfg['token']})
    if status == 404:  # migration not applied yet
        print(f'  {label}: {todo_fn} not available yet, skipped')
        return
    if status != 200 or not isinstance(todo, list):
        print(f'  {label}: could not list rows (status {status}), skipped')
        return
    logos, skipped = [], 0
    deadline = time.monotonic() + LOGO_BUDGET
    for t in todo[:100]:  # RPC cap
        if time.monotonic() > deadline:
            print(f'  {label}: time budget used, rest waits for next sync')
            break
        # type() not isinstance(): a JSON true must not pass as link id 1
        if not (isinstance(t, dict) and type(t.get(id_key)) is id_type and valid_domain(t.get('app_domain'))):
            skipped += 1
            continue
        logos.append({id_key: t[id_key], 'app_domain': t['app_domain'], 'logo_data': fetch_logo(t['app_domain'])})
    if not logos:
        print(f'  {label}: 0 saved, 0 none, {skipped} skipped')
        return
    status, res = fx_rpc(cfg, set_fn, {'p': {'token': cfg['token'], 'logos': logos}})
    if status != 200 or not isinstance(res, dict):
        print(f'  {label}: saving failed (status {status}), will retry next sync')
        return
    print(f"  {label}: {res.get('saved', 0)} saved, {res.get('empty', 0)} none, {res.get('skipped', 0) + skipped} skipped")


def fill_logos_safe(cfg):
    # Broad catch on purpose: logos are optional and must never fail the SMS sync (HTTPException, json, timeout...).
    # Each kind is caught on its own so a link-logo failure never stops merchant logos, and the other way round.
    for kind in LOGO_KINDS:
        try:
            fill_logos(cfg, kind)
        except Exception as e:
            print(f'  {kind[4]}: failed ({type(e).__name__}), will retry next sync')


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
    flags = {'--full', '--dry-run'}
    if any(a not in flags for a in sys.argv[1:]):
        print('usage: python3 -I mac-sync/sync.py [--full] [--dry-run]', file=sys.stderr)
        sys.exit(2)
    full, dry = '--full' in sys.argv, '--dry-run' in sys.argv
    state = {} if full or not os.path.exists(STATE) else json.load(open(STATE))
    rows = load(state.get('last_rowid', 0))
    sms, tx, accounts = build(rows)
    print(f'{len(sms)} new bank SMS, {len(tx)} transactions, {len(accounts)} accounts')
    if dry:
        return
    cfg = json.load(open(os.path.join(HERE, 'config.json')))
    if not rows:
        fill_rates_safe(cfg)
        fill_logos_safe(cfg)
        return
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
    fill_rates_safe(cfg)
    fill_logos_safe(cfg)
    print('Done.')


if __name__ == '__main__':
    main()
