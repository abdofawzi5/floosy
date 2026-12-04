import test from 'node:test';
import assert from 'node:assert/strict';
import { select, summary, trend, byCategory, byTag, byMerchant, biggest, toUsd } from '../screens/report-calc.js';

const cats = new Map([['food', { type: 'expense' }], ['fun', { type: 'expense' }], ['pay', { type: 'income' }]]);
const row = (occurred_at, spend_amount, o = {}) => ({ occurred_at, spend_amount, category_id: 'food', tag_ids: [], merchant_id: null, ...o });
const range = { from: '2026-11-01', to: '2026-11-30' };

test('range edges use the Cairo day (UTC+2 in November)', () => {
  const rows = [
    row('2026-10-31T22:00:00Z', 10), // 1 Nov 00:00 Cairo: in
    row('2026-10-31T21:59:00Z', 20), // 31 Oct Cairo: out
    row('2026-11-30T21:59:00Z', 30), // 30 Nov 23:59 Cairo: in
    row('2026-11-30T22:00:00Z', 40), // 1 Dec Cairo: out
  ];
  assert.deepEqual(select(rows, range, cats).map(r => r.spend_amount), [10, 30]);
});

test('non-spending rows are dropped', () => {
  const rows = [row('2026-11-05T10:00:00Z', 5, { category_id: 'pay' }), row('2026-11-05T10:00:00Z', 0), row('2026-11-05T10:00:00Z', null), row('2026-11-05T10:00:00Z', 7)];
  assert.equal(select(rows, range, cats).length, 1);
});

test('OR within a filter, AND across filters, empty = all', () => {
  const rows = [
    row('2026-11-05T10:00:00Z', 1, { category_id: 'food', tag_ids: ['a'], merchant_id: 'm1' }),
    row('2026-11-05T10:00:00Z', 2, { category_id: 'fun', tag_ids: ['b', 'c'], merchant_id: 'm2' }),
    row('2026-11-05T10:00:00Z', 4, { category_id: 'fun', tag_ids: [], merchant_id: 'm1' }),
  ];
  const v = f => select(rows, { ...range, ...f }, cats).map(r => r.spend_amount);
  assert.deepEqual(v({}), [1, 2, 4]);
  assert.deepEqual(v({ cats: ['food', 'fun'] }), [1, 2, 4]);
  assert.deepEqual(v({ tags: ['a', 'c'] }), [1, 2]);
  assert.deepEqual(v({ tags: ['a', 'c'], merchants: ['m1'] }), [1]);
  assert.deepEqual(v({ cats: ['fun'], merchants: ['m1'] }), [4]);
  assert.deepEqual(v({ tags: ['zzz'] }), []);
});

test('summary: refunds net off but are not counted; average per day clips to today', () => {
  const rows = [row('2026-11-05T10:00:00Z', 100), row('2026-11-06T10:00:00Z', 50), row('2026-11-06T11:00:00Z', -30)];
  const s = summary(rows, { ...range, today: '2026-11-10' });
  assert.deepEqual([s.total, s.count, s.days, s.perDay, s.perTxn], [120, 2, 10, 12, 60]);
  assert.equal(summary(rows, { ...range, today: '2026-12-31' }).days, 30);
  const e = summary([], { ...range, today: '2026-11-10' });
  assert.deepEqual([e.total, e.count, e.perDay, e.perTxn], [0, 0, null, null]);
  assert.equal(summary(rows, { ...range, today: '2026-10-31' }).perDay, null); // range not started
});

test('trend: day buckets at 62 days, month at 63; zeros present; sums match', () => {
  const rows = [row('2026-11-05T10:00:00Z', 100), row('2026-12-20T10:00:00Z', 50)];
  const d = trend(rows, '2026-11-01', '2026-12-31'); // 61 days
  assert.equal(d.unit, 'day');
  assert.equal(d.buckets.length, 61);
  const d62 = trend(rows, '2026-11-01', '2027-01-01'); // 62 days
  assert.equal(d62.unit, 'day');
  const m = trend(rows, '2026-11-01', '2027-01-02'); // 63 days
  assert.equal(m.unit, 'month');
  assert.deepEqual(m.buckets.map(b => [b.key, b.value, b.count]), [['2026-11', 100, 1], ['2026-12', 50, 1], ['2027-01', 0, 0]]);
  assert.equal(d.buckets.reduce((s, b) => s + b.value, 0), 150);
  assert.equal(d.buckets[4].value, 100);
});

test('breakdowns, Other row, biggest', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
  const rows = ids.map((id, i) => row('2026-11-05T10:00:00Z', 100 - i, { category_id: id, tag_ids: [id], merchant_id: id }));
  const c = byCategory(rows);
  assert.equal(c.length, 6);
  assert.deepEqual([c[5].id, c[5].spent, c[5].count, c[5].isOther], ['other', 95 + 94, 2, true]);
  assert.equal(byTag(rows, 10).length, 7);
  assert.equal(byMerchant(rows, 3).length, 3);
  assert.equal(byMerchant([row('2026-11-05T10:00:00Z', 5)]).length, 0);
  assert.deepEqual(biggest([...rows, row('2026-11-05T10:00:00Z', -500)], 2).map(r => r.spend_amount), [100, 99]);
});

test('toUsd: own month rate, missing months listed and rows left out', () => {
  const rows = [row('2026-10-05T10:00:00Z', 500), row('2026-11-05T10:00:00Z', 1000), row('2026-11-06T10:00:00Z', 100), row('2026-09-05T10:00:00Z', 9)];
  const rates = { '2026-10': 50, '2026-11': 40 };
  const u = toUsd(rows, m => rates[m]);
  assert.deepEqual(u.rows.map(r => r.spend_amount), [10, 25, 2.5]);
  assert.deepEqual(u.missing, [{ month: '2026-09', count: 1 }]);
});
