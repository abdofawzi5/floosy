"""Pure matcher: statement rows against existing transactions. No I/O.

A row matches an existing transaction of the same amount and currency dated within +-days.
A transaction is matched to at most one row; any doubt (several candidates, or several rows wanting
the same transaction) is reported as 'ambiguous' with the candidate ids, never guessed.
"""
from datetime import date, datetime
from zoneinfo import ZoneInfo

CAIRO = ZoneInfo('Africa/Cairo')


def cairo_date(occurred_at):
    return datetime.fromisoformat(occurred_at.replace('Z', '+00:00')).astimezone(CAIRO).date()


def match(rows, existing, days=3):
    """rows: [{'date': date, 'amount': number, 'currency': 'EGP'}]; existing: [{'id','occurred_at','amount','currency'}].
    Returns one dict per row, in order: {'index', 'status': 'matched'|'new'|'ambiguous', 'transaction_id'|'candidates'}."""
    ex = [(t['id'], cairo_date(t['occurred_at']), round(float(t['amount']) * 100), t['currency']) for t in existing]
    cands = [[i for i, d, amt, cur in ex
              if cur == r['currency'] and amt == round(float(r['amount']) * 100) and abs((d - r['date']).days) <= days]
             for r in rows]
    claims = {}
    for c in cands:
        for i in c:
            claims[i] = claims.get(i, 0) + 1
    out = []
    for n, c in enumerate(cands):
        if not c:
            out.append({'index': n, 'status': 'new'})
        elif len(c) == 1 and claims[c[0]] == 1:
            out.append({'index': n, 'status': 'matched', 'transaction_id': c[0]})
        else:
            out.append({'index': n, 'status': 'ambiguous', 'candidates': c})
    return out
