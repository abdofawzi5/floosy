// 217: Subscriptions summary math (made-up data).
import test from 'node:test';
import assert from 'node:assert/strict';
import { costs, noCycle, yearlyBilled, renewing, needsLook, aboutEgp, plan, STOPPED, FAILING } from '../screens/sub-summary-calc.js';

const s = (id, amount, cycle, extra = {}) => ({ id, amount, currency: 'EGP', cycle, next_renewal: null, ...extra });

test('cycle factors: monthly x1/x12, yearly /12 and x1, weekly 52/12', () => {
  const c = costs([s(1, 100, 'Monthly'), s(2, 1200, 'Yearly'), s(3, 12, 'Weekly'), s(4, 300, 'Quarterly'), s(5, 600, 'Half-yearly')]);
  assert.ok(Math.abs(c.EGP.month - (100 + 100 + 52 + 100 + 100)) < 1e-9);
  assert.ok(Math.abs(c.EGP.year - (1200 + 1200 + 624 + 1200 + 1200)) < 1e-9);
});

test('currencies stay apart; yearly is not rounded monthly x 12', () => {
  const c = costs([s(1, 10, 'Yearly', { currency: 'USD' }), s(2, 5, 'Monthly')]);
  assert.deepEqual(Object.keys(c).sort(), ['EGP', 'USD']);
  assert.equal(c.USD.year, 10); assert.ok(Math.abs(c.USD.month * 12 - 10) < 1e-9);
});

test('stopped rows are left out; failing still counts', () => {
  const c = costs([s(1, 100, 'Monthly', { status: STOPPED }), s(2, 50, 'Monthly', { status: FAILING })]);
  assert.equal(c.EGP.month, 50);
});

test('link wins over the detected row; empty link cycle falls back', () => {
  const r = s(1, 100, 'Monthly', { next_renewal: '2026-12-05', link: { amount: 120, currency: 'EGP', cycle: null, next_renewal: null } });
  assert.deepEqual(plan(r), { amount: 120, currency: 'EGP', cycle: 'Monthly', next: '2026-12-05' });
  assert.equal(costs([r]).EGP.month, 120);
});

test('an orphan link counts from its own fields', () => {
  const o = { orphan: true, amount: 40, currency: 'EGP', cycle: 'Yearly', link: { amount: 40, currency: 'EGP', cycle: 'Yearly' } };
  assert.equal(costs([o]).EGP.year, 40); assert.equal(yearlyBilled([o]).length, 1);
});

test('renewing: 0..7 days, earliest first, no stopped or failing', () => {
  const t = '2026-12-01';
  const rows = [s(1, 1, 'Monthly', { next_renewal: '2026-12-08' }), s(2, 1, 'Monthly', { next_renewal: '2026-12-02' }), s(3, 1, 'Monthly', { next_renewal: '2026-12-09' }),
    s(4, 1, 'Monthly', { next_renewal: '2026-12-03', status: FAILING }), s(5, 1, 'Monthly', { next_renewal: '2026-12-03', status: STOPPED }), s(6, 1, 'Monthly', { next_renewal: '2026-11-30' })];
  assert.deepEqual(renewing(rows, t).map(r => r.id), [2, 1]);
});

test('needsLook and aboutEgp', () => {
  assert.ok(needsLook(s(1, 12, 'Monthly', { previous_price: 10 })));
  assert.ok(needsLook(s(1, 10, 'Monthly', { status: STOPPED })));
  assert.ok(!needsLook(s(1, 10, 'Monthly', { previous_price: 10, link: {} })));
  assert.equal(aboutEgp(2, 50), 100); assert.equal(aboutEgp(2, null), null);
});

test('needsLook: differs, unlinked and failing count; linked rows and orphan links do not', () => {
  const link = { amount: 10 };
  assert.ok(needsLook(s(1, 10, 'Monthly', { link, differs: true })));
  assert.ok(needsLook(s(1, 10, 'Monthly', { status: FAILING, link })));
  assert.ok(needsLook(s(1, 10, 'Monthly')));
  assert.ok(!needsLook(s(1, 10, 'Monthly', { link })));
  assert.ok(!needsLook({ orphan: true, link, amount: 10, currency: 'EGP', cycle: 'Monthly' }));
});

test('detected row costs per_cycle charges; a link price is per plan', () => {
  assert.equal(costs([s(1, 100, 'Monthly', { per_cycle: 2 })]).EGP.month, 200);
  assert.equal(costs([s(1, 100, 'Monthly', { per_cycle: 2, link: { amount: 120, currency: 'EGP' } })]).EGP.month, 120);
});

test('an orphan with no cycle is left out of totals and listed', () => {
  const o = { orphan: true, amount: 40, currency: 'EGP', cycle: null, link: { amount: 40, currency: 'EGP', cycle: null } };
  assert.deepEqual(costs([o, s(1, 5, 'Monthly')]), { EGP: { month: 5, year: 60 } });
  assert.deepEqual(noCycle([o, s(1, 5, 'Monthly')]), [o]);
});

test('needsLook: unlinked row needs a look, but not one whose last charge is linked (owned by a newer row)', () => {
  assert.ok(needsLook(s(1, 5, 'Monthly', { link: null })));
  assert.ok(!needsLook(s(1, 5, 'Monthly', { link: null, linkedTo: { id: 1 } })));
});
