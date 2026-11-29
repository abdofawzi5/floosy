import test from 'node:test';
import assert from 'node:assert/strict';
import { cumulative, paceLine, niceMax, dayTicks, monthValues } from '../screens/chart-trend-calc.js';
import { ranked, budgetState, donutSlices } from '../screens/chart-category-calc.js';

const days = [{ day: 1, spent_egp: 10 }, { day: 2, spent_egp: 0 }, { day: 3, spent_egp: 5 }, { day: 4, spent_egp: 99 }];

test('cumulative ends at the month total', () => {
  const c = cumulative(days, 4, null);
  assert.equal(c.length, 5);
  assert.equal(c[4], 114);
  assert.equal(cumulative(days, 4, 99)[4], 114); // today past the end = closed month
  assert.equal(cumulative(days, 4, 3)[3], 15);
  assert.deepEqual(cumulative(days, 4, 0), [0]);
  assert.equal(cumulative([], 3, null)[3], 0); // missing days count as 0
});

test('paceLine', () => {
  assert.deepEqual(paceLine(cumulative(days, 4, 3), 4), { from: 3, to: 4, end: 20 });
  assert.equal(paceLine(cumulative(days, 4, null), 4), null);
  assert.equal(paceLine([0], 4), null);
});

test('niceMax / dayTicks / monthValues', () => {
  assert.deepEqual(niceMax([]), { step: 1, max: 1 });
  assert.equal(niceMax([8316]).max, 10000);
  assert.equal(niceMax([7020]).max, 8000);
  assert.equal(dayTicks(31).join(), '1,8,15,22,31');
  const v = monthValues([{ month: 'a', spent_egp: 100, rate: 50 }, { month: 'b', spent_egp: 100, rate: null }], true, m => m === 'a');
  assert.deepEqual(v, [{ month: 'a', v: 2, est: true }, { month: 'b', v: null, est: false }]);
  assert.equal(monthValues([{ month: 'a', spent_egp: '7', rate: null }], false, () => true)[0].v, 7);
});

test('budgetState three kinds', () => {
  assert.deepEqual(budgetState(150, 100), { kind: 'over', diff: 50 });
  assert.deepEqual(budgetState(100, 100), { kind: 'of', diff: 0 });
  assert.deepEqual(budgetState(50, 100), { kind: 'of', diff: 0 });
  assert.equal(budgetState(5, null).kind, 'none');
  assert.equal(budgetState(5, 0).kind, 'none');
});

test('ranked drops non-positive, sorts, maps budget', () => {
  const cats = [{ id: 'a', monthly_budget_egp: '100' }, { id: 'b', monthly_budget_egp: null }];
  const r = ranked([{ category_id: 'b', spent_egp: '5' }, { category_id: 'a', spent_egp: '150' }, { category_id: null, spent_egp: '-3' }, { category_id: 'x', spent_egp: '20' }], cats);
  assert.deepEqual(r.map(x => x.id), ['a', 'x', 'b']);
  assert.equal(r[0].budget, 100);
  assert.equal(r[1].cat, null);
});

test('donutSlices', () => {
  const sum = (a, k) => a.reduce((x, s) => x + s[k], 0);
  const d = donutSlices([{ id: 'a', v: 50 }, { id: 'b', v: 30 }, { id: 'c', v: 18 }, { id: 'd', v: 1 }, { id: 'e', v: 1 }]);
  assert.ok(d.chart);
  assert.deepEqual(d.slices.map(s => s.id), ['a', 'b', 'c', 'other']); // <3% grouped
  assert.deepEqual(d.slices[3].other, ['d', 'e']);
  assert.equal(sum(d.slices, 'p'), 100);
  const many = donutSlices(Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, v: 10 - i * 0.5 })));
  assert.equal(many.slices.length, 8); // 7 named + other
  assert.equal(many.slices[7].other.length, 2);
  assert.equal(sum(many.slices, 'p'), 100);
  assert.equal(donutSlices([{ id: 'a', v: 70 }, { id: 'b', v: 30 }]).chart, false); // fewer than 3: list only
  assert.deepEqual(donutSlices([]), { slices: [], total: 0, chart: false });
  assert.equal(donutSlices([{ id: 'a', v: 0 }]).chart, false);
});
