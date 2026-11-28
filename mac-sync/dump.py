import sqlite3, json, re, sys
db = sqlite3.connect('file:'+sys.argv[1]+'?mode=ro', uri=True)
def body(ab):
    if not ab: return None
    b = bytes(ab)
    i = b.find(b'NSString')
    if i < 0: return None
    j = b.find(b'+', i)  # length prefix marker
    if j < 0: return None
    n = b[j+1]; k = j+2
    if n == 0x81: n = int.from_bytes(b[k:k+2],'little'); k += 2
    elif n == 0x82: n = int.from_bytes(b[k:k+3],'little'); k += 3
    return b[k:k+n].decode('utf-8','replace')
rows = db.execute("""select h.id, m.date/1000000000+978307200, m.text, m.attributedBody
 from message m join handle h on m.handle_id=h.ROWID
 where h.id like '%CIB%' or h.id like '%HSBC%' order by m.date""").fetchall()
out = [{"s":s,"t":t,"x":x or body(ab)} for s,t,x,ab in rows]
json.dump(out, open(sys.argv[2],'w'), ensure_ascii=False)
print(len(out), sum(1 for o in out if not o['x']))
