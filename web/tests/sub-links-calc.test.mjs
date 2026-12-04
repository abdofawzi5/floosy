// 276: stored-link matching (made-up data). Charges are noon UTC so the Cairo day equals the UTC day.
import test from 'node:test';
import assert from 'node:assert/strict';
import { matchLinks, subCategory } from '../screens/sub-links-calc.js';

const sub = (m, amount, last = '2026-11-12', cur = 'EGP') => ({ id: `${m}-${amount}`, merchant_id: m, currency: cur, amount, last_charge: last });
const link = (id, m, amount, cur = 'EGP') => ({ id, merchant_id: m, currency: cur, amount, name: `L${id}` });
const tx = (linkId, m, amount, day = '2026-11-12', cur = 'EGP') => ({ id: `t${linkId}${day}`, merchant_id: m, currency: cur, amount, kind: 'charge', occurred_at: `${day}T12:00:00Z`, subscription_link_id: linkId });

test('row gets the link of its last charge; amount only identifies the charge', () => {
  const { rows, orphans } = matchLinks([sub('A', 10), sub('A', 20)], [link(1, 'A', 10)], [tx(1, 'A', 10)]);
  assert.equal(rows[0].link.id, 1); assert.equal(rows[0].differs, false); assert.equal(rows[1].link, null); assert.equal(orphans.length, 0);
});

test('link price differs from last linked charge -> differs', () => {
  const { rows } = matchLinks([sub('A', 12)], [link(1, 'A', 10)], [tx(1, 'A', 12)]);
  assert.equal(rows[0].link.id, 1); assert.equal(rows[0].differs, true);
});

test('link with no linked transaction is an orphan, even beside an unlinked row', () => {
  const r = matchLinks([sub('A', 12)], [link(1, 'A', 10)], []);
  assert.equal(r.rows.length, 1); assert.equal(r.rows[0].link, null); assert.equal(r.orphans.length, 1); assert.equal(r.orphans[0].orphan, true);
});

test('link with linked charges but no detected row becomes a row with its last charge, no status', () => {
  const r = matchLinks([], [link(1, 'A', 10)], [tx(1, 'A', 10, '2026-10-01'), tx(1, 'A', 11, '2026-11-12')]);
  assert.equal(r.orphans.length, 0);
  const x = r.rows[0];
  assert.deepEqual([x.link.id, x.amount, x.last_charge, x.status, x.differs, x.orphan], [1, 11, '2026-11-12', undefined, true, undefined]);
});

test('two rows map to one link: the newest last charge keeps it', () => {
  const r = matchLinks([sub('A', 10, '2026-10-12'), sub('A', 12, '2026-11-12')], [link(1, 'A', 12)], [tx(1, 'A', 10, '2026-10-12'), tx(1, 'A', 12)]);
  assert.equal(r.rows[0].link, null); assert.equal(r.rows[1].link.id, 1);
});

test('same amount, different merchants: each takes its own link', () => {
  const r = matchLinks([sub('A', 10), sub('B', 10)], [link(1, 'B', 10), link(2, 'A', 10)], [tx(1, 'B', 10), tx(2, 'A', 10)]);
  assert.equal(r.rows[0].link.id, 2); assert.equal(r.rows[1].link.id, 1);
});

test('different currency or day does not match', () => {
  const r = matchLinks([sub('A', 10, '2026-11-12', 'USD')], [link(1, 'A', 10)], [tx(1, 'A', 10, '2026-11-11')]);
  assert.equal(r.rows[0].link, null);
});

test('amounts compare to 2 decimals (numeric string vs number)', () => {
  const r = matchLinks([sub('A', 9.5)], [link(1, 'A', '9.50')], [tx(1, 'A', '9.50')]);
  assert.equal(r.rows[0].link.id, 1); assert.equal(r.rows[0].differs, false);
});

test('shared = merchant has several links', () => {
  const r = matchLinks([sub('A', 10), sub('B', 5)], [link(1, 'A', 10), link(2, 'A', 20), link(3, 'B', 5)], [tx(1, 'A', 10), tx(3, 'B', 5)]);
  assert.equal(r.rows[0].shared, true); assert.equal(r.rows[1].shared, false); assert.equal(r.orphans[0].shared, true);
});

test('no links: rows unlinked, no orphans', () => {
  const r = matchLinks([sub('A', 10)], [], []);
  assert.ok(r.rows[0].link === null && !r.rows[0].differs && !r.rows[0].shared); assert.equal(r.orphans.length, 0);
});

test('orphan carries its own fields', () => {
  const r = matchLinks([], [{ ...link(1, 'A', 10), cycle: 'monthly', next_renewal: '2030-01-01' }], []);
  assert.deepEqual([r.orphans[0].id, r.orphans[0].cycle, r.orphans[0].next_renewal, r.orphans[0].amount], ['link-1', 'monthly', '2030-01-01', 10]);
});

test('subCategory: link, else merchant, else null', () => {
  assert.equal(subCategory({ category_id: 'x' }, { category_id: 'y' }), 'x');
  assert.equal(subCategory({ category_id: null }, { category_id: 'y' }), 'y');
  assert.equal(subCategory({}, undefined), null);
});

test('a newer linked refund or declined row is not the last charge', () => {
  const r = matchLinks([], [link(1, 'A', 10)], [tx(1, 'A', 10, '2026-10-01'), { ...tx(1, 'A', 3, '2026-11-20'), kind: 'refund' }, { ...tx(1, 'A', 4, '2026-11-21'), kind: 'declined' }]);
  assert.deepEqual([r.rows[0].amount, r.rows[0].last_charge, r.rows[0].differs], [10, '2026-10-01', false]);
  const o = matchLinks([], [link(1, 'A', 10)], [{ ...tx(1, 'A', 10), kind: 'refund' }]);
  assert.equal(o.rows.length, 0); assert.equal(o.orphans.length, 1);
});

import { groupByApp } from '../screens/sub-links-calc.js';
const gr = (id, name, domain, logo_data) => ({ id, link: { name, app_domain: domain, logo_data } });

test('groupByApp: 2+ rows on one domain group, a lone row and no domain stay single', () => {
  const out = groupByApp([gr(1, 'Kids', ' Streamly.Example '), gr(2, 'Family', 'streamly.example', 'data:x'), gr(3, 'Solo', 'solo.example'), gr(4, 'None', null), { id: 5, link: null }]);
  const g = out.find(x => x.domain); assert.equal(g.rows.length, 2); assert.equal(g.logo, 'data:x'); assert.deepEqual(g.rows.map(r => r.id), [2, 1]);
  assert.equal(out.filter(x => !x.domain).length, 3);
});

test('groupByApp: name = most common, tie -> shortest, none -> domain; merchant never a key', () => {
  const m = (id, name, d) => ({ ...gr(id, name, d), merchant_id: 'M' });
  assert.equal(groupByApp([m(1, 'Pro Plan', 'a.example'), m(2, 'pro plan', 'a.example'), m(3, 'X', 'a.example')])[0].name, 'Pro Plan');
  assert.equal(groupByApp([m(1, 'Longer', 'a.example'), m(2, 'Short', 'a.example')])[0].name, 'Short');
  assert.equal(groupByApp([m(1, ' ', 'a.example'), m(2, '', 'a.example')])[0].name, 'a.example');
  assert.equal(groupByApp([m(1, 'A', 'a.example'), m(2, 'B', 'b.example')]).length, 2);
});

test('groupByApp: two Streamflix links on one domain -> one group, 2 rows, prices intact', () => {
  const s = (id, name, amount, account) => ({ id, amount, account, link: { id, name, app_domain: 'streamflix.example', amount } });
  const out = groupByApp([s(1, 'Streamflix', 50, 'Card A'), s(2, 'Streamflix', 120, 'Card B')]);
  assert.equal(out.length, 1);
  assert.equal(out[0].name, 'Streamflix');
  assert.equal(out[0].rows.length, 2);
  assert.deepEqual(out[0].rows.map(r => [r.amount, r.account, r.link.amount]), [[50, 'Card A', 50], [120, 'Card B', 120]]);
});

test('groupByApp: several links on one merchant with different domains -> separate singles, no group', () => {
  const m = (id, name, d) => ({ id, merchant_id: 'M', link: { id, name, app_domain: d } });
  const out = groupByApp([m(1, 'Alpha', 'a.example'), m(2, 'Beta', 'b.example'), m(3, 'Gamma', 'c.example')]);
  assert.equal(out.length, 3);
  assert.ok(out.every(g => g.domain === undefined && g.rows.length === 1));
});

test('groupByApp: empty or whitespace-only domain -> single, never grouped together', () => {
  const r = (id, d) => ({ id, link: { name: 'N' + id, app_domain: d } });
  const out = groupByApp([r(1, ''), r(2, '   '), r(3, '')]);
  assert.equal(out.length, 3);
  assert.ok(out.every(g => g.domain === undefined && g.rows.length === 1));
});

test('groupByApp: name tie on count and length -> alphabetical', () => {
  const r = (id, name) => ({ id, link: { name, app_domain: 'a.example' } });
  assert.equal(groupByApp([r(1, 'Bravo'), r(2, 'Alpha')])[0].name, 'Alpha');
});

test('groupByApp: logo = first non-empty link logo, null if none', () => {
  const r = (id, logo) => ({ id, link: { name: 'X', app_domain: 'a.example', logo_data: logo } });
  assert.equal(groupByApp([r(1, null), r(2, ''), r(3, 'data:y')])[0].logo, 'data:y');
  assert.equal(groupByApp([r(1, undefined), r(2, '')])[0].logo, null);
});

test('groupByApp: output sorted by display name across groups and singles; no row lost', () => {
  const r = (id, name, d) => ({ id, link: d === undefined ? { name } : { name, app_domain: d } });
  const input = [r(1, 'Zed'), r(2, 'Mid', 'm.example'), r(3, 'Abc'), r(4, 'Mid2', 'm.example'), r(5, 'Mid2', 'm.example'), r(6, 'Kilo', 'k.example')];
  const out = groupByApp(input);
  const labels = out.map(g => g.name ?? g.rows[0].link.name);
  assert.deepEqual(labels, ['Abc', 'Kilo', 'Mid2', 'Zed']);
  const ids = out.flatMap(g => g.rows.map(x => x.id)).sort((a, b) => a - b);
  assert.deepEqual(ids, [1, 2, 3, 4, 5, 6]);
});

test('groupByApp: rows inside a group sort by the nameOf callback', () => {
  const r = (id, name, merchant) => ({ id, merchant_id: merchant, link: { name, app_domain: 'a.example' } });
  const nameOf = row => ({ M1: 'Yak', M2: 'Bee' })[row.merchant_id];
  const out = groupByApp([r(1, 'X', 'M1'), r(2, 'Y', 'M2')], nameOf);
  assert.deepEqual(out[0].rows.map(x => x.id), [2, 1]);
});

const notSub = (src, m, amount, day = '2026-11-12') => ({ ...tx(null, m, amount, day), id: `n${m}${day}`, subscription_link_source: src });

test('last charge marked not a subscription (claude or manual) hides the detected row', () => {
  for (const src of ['claude', 'manual']) {
    const r = matchLinks([sub('A', 10), sub('B', 10)], [], [notSub(src, 'A', 10)]);
    assert.deepEqual(r.rows.map(x => x.merchant_id), ['B']);
  }
});

test('auto null-link charge never hides the row', () => {
  assert.equal(matchLinks([sub('A', 10)], [], [notSub('auto', 'A', 10)]).rows.length, 1);
});

test('linked charge on the same day and amount wins over a not-a-subscription one', () => {
  const r = matchLinks([sub('A', 10)], [link(1, 'A', 10)], [notSub('manual', 'A', 10), tx(1, 'A', 10)]);
  assert.equal(r.rows.length, 1); assert.equal(r.rows[0].link.id, 1);
});

test('not-a-subscription charge never becomes a link last charge', () => {
  const r = matchLinks([], [link(1, 'A', 10)], [tx(1, 'A', 10, '2026-10-01'), notSub('claude', 'A', 99, '2026-11-20')]);
  assert.equal(r.rows[0].amount, 10); assert.equal(r.rows[0].differs, false);
});
