import test from 'node:test';
import assert from 'node:assert/strict';
import { totals, delta, left, convert, rateNotice, daysIn, dayTotals, kpis } from '../screens/overview-calc.js';

test('totals: null/missing columns never give NaN', () => {
  const t = totals({ spent_egp: '10.5', card_egp: null, foreign_pending: { USD: 5 } });
  assert.equal(t.spent, 10.5);
  assert.deepEqual(t.pending, { USD: 5 });
  for (const v of Object.values(totals())) if (typeof v === 'number') assert.ok(!Number.isNaN(v));
  assert.deepEqual(totals({ foreign_pending: null }).pending, {});
  assert.equal(totals({ salary_egp: 'abc' }).salary, 0);
});

test('delta: previous 0 or null gives null', () => {
  assert.equal(delta(110, 100), 10);
  assert.equal(delta(90, 100), -10);
  assert.equal(delta(5, 0), null);
  assert.equal(delta(5, null), null);
  assert.equal(delta(0, 100), -100);
});

test('left and convert', () => {
  assert.equal(left(100, 130), -30);
  assert.equal(convert(100, 50), 2);
  assert.equal(convert(100, null), null);
  assert.equal(convert(100, 0), null);
});

test('rateNotice three states', () => {
  assert.equal(rateNotice(undefined), 'missing');
  assert.equal(rateNotice({ egp_per_usd: null }), 'missing');
  assert.equal(rateNotice({ egp_per_usd: 50, estimated: true }), 'estimated');
  assert.equal(rateNotice({ egp_per_usd: 50, estimated: false }), 'none');
});

test('daysIn and dayTotals', () => {
  assert.equal(daysIn('2026-02'), 28);
  assert.equal(daysIn('2028-02'), 29);
  assert.equal(daysIn('2026-12'), 31);
  const d = dayTotals([{ occurred_at: '2026-11-03T10:00:00Z', spend_amount: 5 }, { occurred_at: '2026-11-03T12:00:00Z', spend_amount: 2 }], '2026-11');
  assert.equal(d.length, 30);
  assert.equal(d[2].spent_egp, 7);
  // 22:30Z on the 3rd is already the 4th in Cairo
  assert.equal(dayTotals([{ occurred_at: '2026-11-03T22:30:00Z', spend_amount: 4 }], '2026-11')[3].spent_egp, 4);
});

test('kpis: current month divides by the day so far', () => {
  const row = { spent_egp: 140, salary_egp: 5000, tx_count: 7, subscriptions_egp: 30, installments_egp: 90 };
  const k = kpis({ row, prev: { subscriptions_egp: 50, installments_egp: 50 }, month: '2026-11', today: '2026-11-14' });
  assert.deepEqual(k, { salary: 5000, perDay: 10, days: 14, txCount: 7, fixed: 120, subs: 30, inst: 90, fixedChange: 20 });
});

test('kpis: closed month divides by days in month', () => {
  const k = kpis({ row: { spent_egp: 300 }, prev: null, month: '2026-11', today: '2026-12-04' });
  assert.equal(k.perDay, 10);
  assert.equal(k.days, 30);
  assert.equal(k.fixedChange, null);
});

test('kpis: empty month and no previous month', () => {
  const k = kpis({ row: undefined, prev: undefined, month: '2026-11', today: '2026-11-01' });
  assert.deepEqual(k, { salary: null, perDay: 0, days: 1, txCount: 0, fixed: 0, subs: 0, inst: 0, fixedChange: null });
});

test('kpis: previous month with no fixed spend or a future month never divides by 0', () => {
  assert.equal(kpis({ row: {}, prev: {}, month: '2026-11', today: '2026-11-05' }).fixedChange, null);
  assert.equal(kpis({ row: { spent_egp: 5 }, month: '2027-01', today: '2026-11-05' }).perDay, null);
});
