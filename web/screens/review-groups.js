// Review: group similar merchants (design: docs/design/review-groups). Pure: no DOM, no fetch.
// Rows are v_review rows: {merchant_id, tx_count, total_egp}.
const PREFIX = /^\s*(?:paypal|sq|sp|google)\s*\*\s*/i;
const SKIP = new Set(['WWW', 'HTTP', 'HTTPS', 'COM', 'THE']);
// Starter list; extend here. A merchant whose first word is one of these stays single.
const GENERIC = new Set('SHOP STORE MARKET MALL PAY PAYMENT ONLINE BANK ATM POS EGYPT CAIRO GIZA'.split(' '));
const n = v => Number(v ?? 0) || 0;

// Shared word of a merchant id, or null when there is no usable word or it is generic.
export function groupKey(merchantId) {
  const words = String(merchantId ?? '').replace(PREFIX, '').toUpperCase().replace(/[^\p{L}\p{M}]+/gu, ' ').split(' ');
  const w = words.find(x => [...x].length >= 3 && !SKIP.has(x));
  return w && !GENERIC.has(w) ? w : null;
}

// {groups:[{key, title, members, count, total}], singles}. Groups: 2+ same key, largest total first
// (ties keep first-seen order); members and singles keep input order.
export function groupMerchants(rows) {
  const by = new Map(), all = rows ?? [];
  for (const r of all) {
    const k = groupKey(r?.merchant_id);
    if (k != null) by.has(k) ? by.get(k).push(r) : by.set(k, [r]);
  }
  const groups = [], grouped = new Set();
  for (const [key, members] of by) {
    if (members.length < 2) continue;
    members.forEach(m => grouped.add(m));
    groups.push({ key, title: key[0] + key.slice(1).toLowerCase(), members,
      count: members.reduce((s, m) => s + n(m.tx_count), 0), total: members.reduce((s, m) => s + n(m.total_egp), 0) });
  }
  groups.sort((a, b) => b.total - a.total);
  return { groups, singles: all.filter(r => !grouped.has(r)) };
}

// Same test as rule_category: plain text = case-insensitive contains, "re:" = regex. Invalid regex -> null.
export function matches(pattern, merchantId) {
  if (!pattern.startsWith('re:')) return merchantId.toUpperCase().includes(pattern.toUpperCase());
  try { return new RegExp(pattern.slice(3), 'i').test(merchantId); } catch { return null; }
}

// Pattern for a group (default = its key) and which members it misses. valid=false on empty/bad regex.
export function rulePattern(group, pattern = group.key) {
  const p = pattern.trim(), ids = group.members.map(m => m.merchant_id);
  const res = p ? ids.map(id => matches(p, id)) : [null];
  const valid = res.every(r => r !== null);
  const unmatched = valid ? ids.filter((_, i) => !res[i]) : [];
  return { pattern: p, valid, matchesAll: valid && !unmatched.length, unmatched };
}

// self-check: node -e "import('./web/screens/review-groups.js').then(m => m.selfCheck())"
export function selfCheck() {
  let bad = 0;
  const ok = (c, m) => { console.assert(c, `review-groups: ${m}`); if (!c) bad++; };
  const k = groupKey;
  ok(k('STREAMLY*MONTHLY 8814') === 'STREAMLY' && k('STREAMLY.COM CAIRO 22') === 'STREAMLY', 'digits, punctuation, city tail');
  ok(k('PAYPAL *STREAMLY') === 'STREAMLY' && k('paypal * streamly') === 'STREAMLY' && k('SQ *CORNER CAFE 112') === 'CORNER', 'processor prefix, case');
  ok(k('WWW.STREAMLY.COM') === 'STREAMLY' && k('GOOGLE *CLOUDBOX') !== k('GOOGLE *MAPFLOW'), 'skip words, different brands');
  ok(k('CAIRO MALL 3') === null && k('AB 12') === null && k('') === null && k(null) === null && k('1234 -- !!') === null, 'generic, short, empty, odd');
  ok(k('صيدلية النور 3') === 'صيدلية' && k('صيدلية النور - المعادي') === 'صيدلية', 'Arabic');
  const r = (merchant_id, tx_count, total_egp) => ({ merchant_id, tx_count, total_egp });
  const rows = [r('FUELPOINT 5521', 1, 50), r('STREAMLY 1', 2, 100), r('STREAMING HUB 9', 1, 900), r('CORNER CAFE 112', 3, 30),
    r('STREAMLY.COM CAIRO', 1, 20), r('CORNER PHARMACY 07', 1, 5), r('LONELY SHOP', 1, 1), r('PAYPAL *STREAMLY', 1, 5), r(null, 1, 1)];
  const { groups, singles } = groupMerchants(rows);
  ok(groups.length === 2 && groups[0].key === 'STREAMLY' && groups[1].key === 'CORNER', 'groups ordered by total');
  ok(groups[0].count === 4 && groups[0].total === 125 && groups[0].title === 'Streamly', 'sums, title');
  ok(groups[0].members.map(m => m.tx_count).join() === '2,1,1', 'members keep input order');
  ok(singles.map(s => s.merchant_id).join('|') === 'FUELPOINT 5521|STREAMING HUB 9|LONELY SHOP|', 'singles; a lone key is no group');
  ok(groupMerchants(null).groups.length === 0 && groupMerchants([]).singles.length === 0, 'empty input');
  const sp = rulePattern(groups[0]);
  ok(sp.pattern === 'STREAMLY' && sp.matchesAll && !sp.unmatched.length, 'default pattern matches all');
  const cp = rulePattern(groups[1]);
  ok(cp.matchesAll && rulePattern(groups[1], 'cafe').unmatched.join() === 'CORNER PHARMACY 07', 'unmatched listed');
  ok(!rulePattern(groups[0], ' ').valid && !rulePattern(groups[0], 're:(').valid && rulePattern(groups[0], 're:STREAM').matchesAll, 'empty, bad regex, re:');
  ok(matches('stream', 'STREAMING HUB 9') === true, 'rule broader than group still matches');
  if (bad) throw new Error(`review-groups: ${bad} check(s) failed`);
}
