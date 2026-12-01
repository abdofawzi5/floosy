// 203: link matching and the price-change merge rule (made-up data).
import test from 'node:test';
import assert from 'node:assert/strict';
import { matchLinks } from '../screens/sub-links-calc.js';

const sub = (m, amount, cur = 'EGP') => ({ id: `${m}-${amount}`, merchant_id: m, currency: cur, amount });
const link = (id, m, amount, cur = 'EGP') => ({ id, merchant_id: m, currency: cur, amount, name: `L${id}` });

test('exact match on merchant, currency, amount', () => {
  const { rows, orphans } = matchLinks([sub('A', 10), sub('A', 20)], [link(1, 'A', 10)]);
  assert.equal(rows[0].link.id, 1); assert.equal(rows[1].link, null); assert.equal(orphans.length, 0);
  assert.equal(rows[0].differs, false);
});

test('one orphan and one unmatched charge merge as a price change', () => {
  const { rows, orphans } = matchLinks([sub('A', 12)], [link(1, 'A', 10)]);
  assert.equal(rows[0].link.id, 1); assert.equal(rows[0].differs, true); assert.equal(orphans.length, 0);
});

test('no merge when two unmatched charges or two orphans share the merchant', () => {
  let r = matchLinks([sub('A', 12), sub('A', 13)], [link(1, 'A', 10)]);
  assert.ok(r.rows.every(x => !x.link)); assert.equal(r.orphans.length, 1);
  r = matchLinks([sub('A', 12)], [link(1, 'A', 10), link(2, 'A', 11)]);
  assert.equal(r.rows[0].link, null); assert.equal(r.orphans.length, 2);
});

test('different currency never merges; link without merchant is an orphan', () => {
  const r = matchLinks([sub('A', 12, 'USD')], [link(1, 'A', 10), { ...link(2, null, 5), merchant_id: null }]);
  assert.equal(r.rows[0].link, null); assert.equal(r.orphans.length, 2); assert.equal(r.orphans[0].orphan, true);
});

test('shared = merchant has several links', () => {
  const r = matchLinks([sub('A', 10), sub('B', 5)], [link(1, 'A', 10), link(2, 'A', 20), link(3, 'B', 5)]);
  assert.equal(r.rows[0].shared, true); assert.equal(r.rows[1].shared, false); assert.equal(r.orphans[0].shared, true);
});

test('no links: every row unlinked, no orphans, none shared', () => {
  const r = matchLinks([sub('A', 10), sub('B', 5)], []);
  assert.ok(r.rows.every(x => x.link === null && !x.differs && !x.shared)); assert.equal(r.orphans.length, 0);
});

test('no subs: every link is an orphan row carrying its own fields', () => {
  const r = matchLinks([], [{ ...link(1, 'A', 10), cycle: 'monthly', next_renewal: '2030-01-01' }]);
  assert.equal(r.rows.length, 0);
  assert.deepEqual([r.orphans[0].id, r.orphans[0].cycle, r.orphans[0].next_renewal, r.orphans[0].amount], ['link-1', 'monthly', '2030-01-01', 10]);
});

test('same amount, different merchants: each pairs only with its own merchant link', () => {
  const r = matchLinks([sub('A', 10), sub('B', 10)], [link(1, 'B', 10), link(2, 'A', 10)]);
  assert.equal(r.rows[0].link.id, 2); assert.equal(r.rows[1].link.id, 1); assert.equal(r.orphans.length, 0);
});

test('same amount, different merchants: an orphan of one never merges into the other', () => {
  const r = matchLinks([sub('B', 10)], [link(1, 'A', 10)]);
  assert.equal(r.rows[0].link, null); assert.equal(r.orphans.length, 1);
});

test('price change merges only within its own merchant while another pair matches exactly', () => {
  const r = matchLinks([sub('A', 12), sub('B', 10)], [link(1, 'A', 10), link(2, 'B', 10)]);
  assert.deepEqual([r.rows[0].link.id, r.rows[0].differs, r.rows[1].link.id, r.rows[1].differs], [1, true, 2, false]);
});

test('link with null merchant never matches a sub, even with equal amount', () => {
  const r = matchLinks([sub('A', 10)], [{ ...link(1, null, 10), merchant_id: null }]);
  assert.equal(r.rows[0].link, null); assert.equal(r.orphans.length, 1); assert.equal(r.orphans[0].shared, false);
});

test('amounts compare to 2 decimals (numeric string from the DB matches a number)', () => {
  const r = matchLinks([sub('A', 9.5)], [link(1, 'A', '9.50')]);
  assert.equal(r.rows[0].link.id, 1); assert.equal(r.rows[0].differs, false);
});
