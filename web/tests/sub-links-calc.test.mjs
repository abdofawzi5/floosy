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
