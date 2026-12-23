import json, re, sys, datetime
AMT=r'([A-Z]{3})\s*([\d,]+(?:\.\d+)?)'
P=[
 ('charge', re.compile(r'card.{0,25}?#\**(\d{4}).{0,25}?charged for '+AMT+r' at (.+?) on ', re.S)),
 ('refund', re.compile(r'card#?\s*\**(\d{4})\s+from (.+?)\s+with '+AMT+'.*refunded', re.S)),
 ('declined', re.compile(r'رفض المعاملة من (.+?) على بطاقتكم.*?(\d{4}) بقيمة ([\d,.]+) ([A-Z]{3})', re.S)),
 ('atm', re.compile(r'تم سحب مبلغ\s+'+AMT+r'\s+من بطاقة الخصم المباشر المنتهية بـ \**(\d+) من (.+?) في', re.S)),
 ('xfer_out', re.compile(r'account \**(\d+) was charged with IPN Outward (?:with amount|for) '+AMT, re.S|re.I)),
 ('xfer_in', re.compile(r'account \**(\d+) was credited with IPN Inward with amount '+AMT, re.S|re.I)),
 ('xfer_out', re.compile(r'account ending with \**(\d+) is debited with amount '+AMT, re.S)),
 ('atm', re.compile(r'تم سحب\s+'+AMT+r'\s+من بطاقة الخصم المباشر المنتهية برقم \**(\d+) من (.+?) يوم', re.S)),
 ('refund_ar', re.compile(r'لقد تم (?:رد|إضافة)\s*'+AMT+r'\s*على بطاقتكم الائتمانية المنتهية بـ#?\s*(\d{4}) من (.+?)(?:\s*\.|>|$)', re.S)),
 ('xfer_out', re.compile(r'HSBC (?:Account|Card) \**(\d+) was debited with IPN outward transfer for '+AMT, re.S)),
 ('xfer_in', re.compile(r'HSBC (?:Account|Card) \**(\d+) was credited with IPN inward transfer for '+AMT, re.S)),
 ('xfer_in', re.compile(r'account \**(\d+) was credited with IPN Inward for '+AMT, re.S|re.I)),
 ('salary', re.compile(r'account has been credited with '+AMT+' from your Employer', re.S)),
 ('card_payment', re.compile(r'تم سداد مبلغ ([\d,.]+)', re.S)),
 # HSBC credit-card purchase, format since 2026-10-31; the period before 'Your available limit' ends the sentence.
 ('charge', re.compile(r'Credit Card ending with \**\s*(\d{4}) has been used for '+AMT+r' on \S+ at (.+?)\.? Your available limit', re.S)),
]
# Optional instalment admin fee stated inside a charge SMS; already part of the charged amount.
FEE=re.compile(r'admin fees? is EGP\s*([\d,]+(?:\.\d+)?)', re.I)
def parse(o):
    x=o['x'] or ''
    for kind,p in P:
        m=p.search(x)
        if not m: continue
        g=m.groups()
        if kind=='charge': card,cur,amt,mer=g
        elif kind=='refund': card,mer,cur,amt=g
        elif kind=='declined': mer,card,amt,cur=g
        elif kind=='atm': cur,amt,card,mer=g
        elif kind=='refund_ar': cur,amt,card,mer=g; kind='refund'
        elif kind=='salary': cur,amt=g; card=''; mer='Employer'
        elif kind in('xfer_out','xfer_in'): card,cur,amt=g; mer=''
        elif kind=='card_payment': amt,=g; cur='EGP'; card=''; mer=''
        fee=FEE.search(x) if kind=='charge' else None
        return dict(kind=kind,fee_egp=float(fee.group(1).replace(',','')) if fee else None,card=card[-4:],cur=cur,amt=float(amt.replace(',','')),merchant=mer.strip(),
                    ts=o['t'],date=datetime.datetime.fromtimestamp(o['t']).strftime('%Y-%m-%d'),bank=o['s'])
    return None
if __name__=='__main__':
    m=json.load(open(sys.argv[1])); out=[]; un=[]
    for o in m:
        r=parse(o); (out.append(r) if r else un.append(o))
    json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)
    import collections
    print(collections.Counter(r['kind'] for r in out), 'unmatched', len(un))
    c=collections.Counter(); ex={}
    for o in un:
        k=(o['s'],re.sub(r'[\d.,:/*]+','#',o['x'] or '')[:50]); c[k]+=1; ex[k]=o['x']
    for k,v in c.most_common(40): print(v,k[0],'|',(ex[k] or '')[:200].replace('\n',' '))
