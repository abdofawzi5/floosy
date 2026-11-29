import test from 'node:test';
import assert from 'node:assert/strict';
import { totals, delta, forecast, left, convert, rateNotice, daysIn, dayTotals } from '../screens/overview-calc.js';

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

test('forecast on day 1 and the last day', () => {
  assert.equal(forecast(100, 1, 30), 3000);
  assert.equal(forecast(900, 30, 30), 900);
  assert.equal(forecast(100, 0, 30), 0);
  assert.equal(forecast(null, 5, 30), 0);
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
