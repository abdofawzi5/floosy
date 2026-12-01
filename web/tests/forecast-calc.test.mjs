import test from 'node:test';
import assert from 'node:assert/strict';
import { steadyForecast, renewalsToCome, selfCheck } from '../screens/overview-calc.js';
import { paceLine } from '../screens/chart-trend-calc.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} vs ${b}`);
const prev = { spent: 18000, fixed: 3000, days: 30 }; // 500 a day

test('self-check passes', () => selfCheck());

test('day 18 example', () => {
  const f = steadyForecast({ spent: 14860, fixed: 4620, day: 18, daysInMonth: 30, toCome: 740, prev });
  near(f.value, 22426.67); near(f.rate, 568.89); assert.equal(f.earlyPace, false); assert.equal(f.parts.daysLeft, 12);
});

test('day 4 uses last month pace', () => {
  const f = steadyForecast({ spent: 4900, fixed: 4000, day: 4, daysInMonth: 30, toCome: 2260, prev });
  near(f.value, 20160); assert.equal(f.earlyPace, true); assert.equal(f.rate, 500);
});

test('day < 7 without last month falls back to this month', () => {
  const f = steadyForecast({ spent: 1000, fixed: 400, day: 3, daysInMonth: 30, toCome: 0, prev: null });
  assert.equal(f.rate, 200); assert.equal(f.earlyPace, false); near(f.value, 1000 + 200 * 27);
  assert.equal(steadyForecast({ spent: 1000, fixed: 400, day: 3, daysInMonth: 30, toCome: 0, prev: { spent: 0, fixed: 0, days: 30 } }).earlyPace, false);
});

test('closed month and day 0 give no forecast; never below spent', () => {
  assert.equal(steadyForecast({ spent: 5, fixed: 0, day: null, daysInMonth: 30, toCome: 0 }), null);
  assert.equal(steadyForecast({ spent: 5, fixed: 0, day: 0, daysInMonth: 30, toCome: 0 }), null);
  const f = steadyForecast({ spent: 100, fixed: 500, day: 10, daysInMonth: 30, toCome: 0 }); // fixed > spent: rate floors at 0
  assert.equal(f.rate, 0); assert.equal(f.value, 100);
});

const sub = (o = {}) => ({ merchant_id: 'STREAMLY', currency: 'EGP', amount: 100, cycle: 'Monthly', next_renewal: '2026-11-20', status: 'Active', ...o });
const run = (subs, links = [], rate = 50) => renewalsToCome(subs, links, '2026-11-18', '2026-11-30', rate);

test('renewals: window, stopped, USD', () => {
  assert.equal(run([sub()]).egp, 100);
  assert.equal(run([sub({ next_renewal: '2026-11-18' })]).egp, 0, 'today is already in spent');
  assert.equal(run([sub({ next_renewal: '2026-12-02' })]).egp, 0);
  assert.equal(run([sub({ status: 'Probably stopped' })]).egp, 0);
  const u = sub({ merchant_id: 'CLOUDCO', currency: 'USD', amount: 9.99 });
  const withRate = run([u]); near(withRate.egp, 499.5); assert.equal(withRate.pendingUsd, 0);
  const noRate = run([u], [], null); assert.equal(noRate.egp, 0); assert.equal(noRate.pendingUsd, 9.99); assert.equal(noRate.items.length, 0);
});

test('renewals: a link overrides the detected date and carries the name', () => {
  const link = { merchant_id: 'STREAMLY', currency: 'EGP', amount: 100, name: 'Streamly Plus', next_renewal: '2026-11-25', cycle: '' };
  const r = run([sub({ next_renewal: '2026-12-20' })], [link]);
  assert.equal(r.egp, 100); assert.equal(r.items[0].linkName, 'Streamly Plus');
});

test('renewals: weekly repeats inside the window', () => {
  assert.equal(run([sub({ cycle: 'Weekly', next_renewal: '2026-11-19' })]).egp, 200); // 19th and 26th
});

test('paceLine ends at the given forecast', () => {
  assert.equal(paceLine([0, 10, 20], 4, 77).end, 77);
  assert.equal(paceLine([0, 10, 20], 4).end, 40);
});

test('day 7 and later use this month, not last month', () => {
  const f = steadyForecast({ spent: 7000, fixed: 0, day: 7, daysInMonth: 30, toCome: 0, prev });
  assert.equal(f.earlyPace, false); near(f.rate, 1000);
});
test('last month with a zero spend or no days is not used', () => {
  assert.equal(steadyForecast({ spent: 100, fixed: 0, day: 3, daysInMonth: 30, toCome: 0, prev: { spent: 500, fixed: 0, days: 0 } }).earlyPace, false);
});
test('toCome adds to the value; last day gives value = spent + toCome', () => {
  const f = steadyForecast({ spent: 900, fixed: 100, day: 30, daysInMonth: 30, toCome: 50 });
  assert.equal(f.value, 950); assert.equal(f.parts.rest, 0);
});
test('renewals: no subs, no amount, no next date, monthly past the window', () => {
  assert.deepEqual(run([]), { egp: 0, pendingUsd: 0, items: [] });
  assert.equal(run([sub({ amount: 0 })]).egp, 0);
  assert.equal(run([sub({ next_renewal: null })]).egp, 0);
});
test('renewals: USD with a rate and a pending USD add up apart', () => {
  const a = sub({ merchant_id: 'CLOUDCO', currency: 'USD', amount: 10 }), b = sub({ merchant_id: 'OTHERCO', currency: 'USD', amount: 5 });
  const r = run([a, sub()], [], 50); assert.equal(r.egp, 600); assert.equal(r.items.length, 2);
  const p = run([a, b], [], 0); assert.equal(p.egp, 0); assert.equal(p.pendingUsd, 15);
});
