"""Read CIB/HSBC SMS from the macOS Messages database and build report.html.

Usage:  python3 -I analyze.py
Needs Full Disk Access for the program running it (Terminal / claude).
Everything stays on this Mac; nothing is sent anywhere.
"""
import json, os, re, sys, sqlite3, datetime, statistics, collections, html

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from parse import parse  # noqa: E402

DB = os.path.expanduser('~/Library/Messages/chat.db')
SENDERS = ('%CIB%', '%HSBC%')
TODAY = datetime.date.today()


def body(ab):
    if not ab:
        return None
    b = bytes(ab)
    i = b.find(b'NSString')
    j = b.find(b'+', i) if i >= 0 else -1
    if j < 0:
        return None
    n, k = b[j + 1], j + 2
    if n == 0x81:
        n, k = int.from_bytes(b[k:k + 2], 'little'), k + 2
    elif n == 0x82:
        n, k = int.from_bytes(b[k:k + 3], 'little'), k + 3
    return b[k:k + n].decode('utf-8', 'replace')


def load_messages():
    db = sqlite3.connect(f'file:{DB}?mode=ro', uri=True)
    q = """select h.id, m.date/1000000000+978307200, m.text, m.attributedBody
           from message m join handle h on m.handle_id=h.ROWID
           where """ + ' or '.join('h.id like ?' for _ in SENDERS) + ' order by m.date'
    return [{'s': s, 't': t, 'x': x or body(ab)} for s, t, x, ab in db.execute(q, SENDERS)]


def norm(m):
    m = re.sub(r'[\*_>]+', ' ', m.upper())
    m = re.sub(r'\s+', ' ', m).strip()
    m = re.sub(r'^(SPOTIFY)( AB)?\b.*', r'\1', m)
    m = re.sub(r'^LINKEDIN.*', 'LINKEDIN PREMIUM', m)
    m = re.sub(r'^CANVA.*', 'CANVA', m)
    m = re.sub(r'^NETFLIX.*', 'NETFLIX', m)
    m = re.sub(r'^APPLE\.COM.?BILL.*', 'APPLE.COM BILL', m)
    m = re.sub(r'^GOOGLE WATCH ?IT.*', 'GOOGLE WATCH IT', m)
    m = re.sub(r'^(GITHUB)[ ,].*', r'\1', m)
    m = re.sub(r'^(GOOGLE ?GSUITE|GSUITE).*', 'GOOGLE WORKSPACE', m)
    m = re.sub(r'^(MY ?FAWRY)$', 'MY FAWRY', m)
    m = re.sub(r'^(OPENAI).*', r'\1', m)
    m = re.sub(r'^(ANTHROPIC|CLAUDE\.AI).*', 'ANTHROPIC / CLAUDE', m)
    m = re.sub(r'^(DIDI|DIDIMOBILITY|DIDI MOBILITY).*', 'DIDI', m)
    m = re.sub(r'^(UBER)( CASH)?$', 'UBER', m)
    return m


def categorize(merchant, rules):
    u = merchant.upper()
    for cat, pats in rules:
        if any(p.upper() in u for p in pats):
            return cat
    return 'Uncategorised'


SUB_CATS = {'Subscriptions & apps', 'Dev & AI tools', 'Bills & telecom'}
SPLIT_BY_AMOUNT = ('APPLE.COM BILL', 'GOOGLE RADARBOT', 'GOOGLE LUDO', 'WE-FBB')  # one merchant, many different subscriptions


def detect_subscriptions(tx):
    groups = collections.defaultdict(list)
    for r in tx:
        if r['kind'] not in ('charge', 'declined'):
            continue
        key = r['m']
        if key.startswith(SPLIT_BY_AMOUNT):
            key = f"{key} · {r['cur']} {r['amt']:g}"
        groups[key].append(r)
    subs = []
    for key, rs in groups.items():
        rs.sort(key=lambda r: r['ts'])
        charged = [r for r in rs if r['kind'] == 'charge']
        if len(rs) < 3 or not charged:
            continue
        # one charge per day max when computing gaps
        days = sorted({datetime.date.fromisoformat(r['date']) for r in rs})
        allgaps = [(b - a).days for a, b in zip(days, days[1:])]
        gaps = [x for x in allgaps if x >= 20][-8:]   # ignore retries / second account same month
        if not gaps:
            continue
        def fits(x, step, tol, maxk):
            k = round(x / step)
            return 1 <= k <= maxk and abs(x - k * step) <= tol * k
        period = step = None
        if any(26 <= x <= 35 for x in gaps) and sum(fits(x, 30.4, 5, 3) for x in gaps) / len(gaps) >= 0.7:
            period, step = 'Monthly', 30.4
        elif any(330 <= x <= 400 for x in gaps) and sum(fits(x, 365, 25, 2) for x in gaps) / len(gaps) >= 0.7:
            period, step = 'Yearly', 365
        if not period:
            continue
        g = step
        recent = gaps
        # how many charges land in one cycle (e.g. two Netflix accounts)
        cutoff = days[-1] - datetime.timedelta(days=int(step * 3))
        n_recent = sum(1 for r in charged if datetime.date.fromisoformat(r['date']) > cutoff)
        per_cycle = max(1, round(n_recent / 3)) if period == 'Monthly' else 1
        amts = [r['amt'] for r in charged[-6:]]
        cat = charged[-1]['cat']
        stable = statistics.pstdev(amts) / max(statistics.mean(amts), 1) < 0.2
        regular = True
        if cat.startswith('Installments') or not (cat in SUB_CATS or (stable and regular and len(days) >= 4)):
            continue
        last = charged[-1]
        last_any = rs[-1]
        last_d = datetime.date.fromisoformat(last_any['date'])
        cands = [d + datetime.timedelta(days=round(g)) for d in days if d + datetime.timedelta(days=round(g)) > days[-1]]
        nxt = min(cands) if cands else last_d + datetime.timedelta(days=round(g))
        overdue = (TODAY - last_d).days
        status = 'Active' if overdue <= g * 1.5 + 5 else 'Probably stopped'
        if last_any['kind'] == 'declined' and status == 'Active':
            status = 'Failing (declined)'
        first_amt = charged[0]['amt']
        subs.append(dict(
            name=key, cat=cat, period=period, cur=last['cur'], amt=last['amt'],
            monthly=last['amt'] * per_cycle * 30.4 / step, per_cycle=per_cycle, count=len(charged), first=charged[0]['date'],
            last=last_any['date'], next=nxt.isoformat() if status != 'Probably stopped' else '',
            status=status, card=last['card'], account=last.get('acct', ''), merchant=last.get('m', ''),
            change=(f"{first_amt:g} → {last['amt']:g}" if abs(last['amt'] - first_amt) > 0.01 else ''), first_amt=first_amt,
        ))
    order = {'Active': 0, 'Failing (declined)': 1, 'Probably stopped': 2}
    subs.sort(key=lambda s: (order[s['status']], s['next'] or s['last']))
    return subs


def main():
    rules = json.load(open(os.path.join(HERE, 'categories.json')))['rules']
    msgs = load_messages()
    tx = [r for r in (parse(o) for o in msgs) if r]
    for r in tx:
        r['m'] = norm(r['merchant']) if r['merchant'] else ''
        if r['kind'] == 'atm':
            r['m'] = 'ATM · ' + r['m']
        if r['kind'] == 'atm':
            r['cat'] = 'Cash withdrawals'
        elif r['kind'] in ('xfer_out', 'xfer_in', 'card_payment', 'salary'):
            r['cat'] = 'Transfers & payments'
        else:
            r['cat'] = categorize(r['m'], rules)
    subs = detect_subscriptions(tx)
    unparsed = len(msgs) - len(tx)
    data = dict(tx=[{k: r[k] for k in ('date', 'kind', 'card', 'cur', 'amt', 'm', 'cat', 'bank')} for r in tx],
                subs=subs, today=TODAY.isoformat(), nmsgs=len(msgs), unparsed=unparsed)
    tpl = open(os.path.join(HERE, 'template.html'), encoding='utf-8').read()
    out = os.path.join(HERE, 'report.html')
    payload = json.dumps(data, ensure_ascii=False).replace('</', '<\\/')
    open(out, 'w', encoding='utf-8').write(tpl.replace('__DATA__', payload))
    print(f'{len(msgs)} messages, {len(tx)} parsed, {len(subs)} recurring charges -> {out}')


if __name__ == '__main__':
    main()
