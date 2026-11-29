import test from 'node:test';
import assert from 'node:assert/strict';
import { startOffset, heat } from '../screens/heatmap-calc.js';
import { leftToday } from '../screens/left-today-calc.js';
import { returned, alerts, cancelCandidates } from '../screens/sub-watch-calc.js';
import { groupStats } from '../screens/sub-group-calc.js';

test('heatmap', () => {
  assert.equal(startOffset('2026-11'), 6); // Sunday, Monday-first
  assert.equal(startOffset('2026-06'), 0);
  assert.deepEqual(heat([], 0), { levels: [], cuts: [], now: 0, longest: 0 });
  const z = heat(Array(30).fill(0), 10);
  assert.equal(z.now, 10);
  assert.ok(z.levels.every(l => l === 0));
  const s = heat([50, 0, 0, 0, 100, 0, 0, 200, 0, 300], 10);
  assert.equal(s.now, 0);
  assert.equal(s.longest, 3);
});

test('leftToday', () => {
  const b = [{ id: 'a', budget: 300 }, { id: 'b', budget: 100 }, { id: 'c', budget: null }];
  const rows = [{ category_id: 'a', amount: 100, today: false }, { category_id: 'b', amount: 40, today: true }, { category_id: 'c', amount: 999, today: true }];
  const r = leftToday(b, rows, 20, 30);
  assert.equal(r.state, 'ok');
  assert.equal(r.daysLeft, 11);
  assert.ok(Math.abs(r.perDay - 300 / 11) < 1e-9);
  assert.equal(leftToday(b, [{ category_id: 'a', amount: 450, today: true }], 10, 30).state, 'over');
  assert.equal(leftToday([{ id: 'd', budget: 0 }], rows, 10, 30).state, 'none');
  assert.equal(leftToday(b, [], 31, 30).daysLeft, 1); // never below 1
});

test('sub-watch', () => {
  const today = '2026-11-20';
  const m = { id: 'a', cycle: 'Monthly', amount: 120, previous_price: 100, first_charge: '2026-01-05', last_charge: '2026-11-05', charges: 11 };
  assert.equal(returned(['2026-01-01', '2026-02-01', '2026-03-17'], 'Monthly'), null);
  assert.equal(returned(['2026-01-01', '2026-02-01', '2026-03-20'], 'Monthly').on, '2026-03-20');
  assert.equal(returned(undefined, 'Monthly'), null);
  const a = alerts([m], {}, today);
  assert.deepEqual(a.map(x => x.type), ['price']);
  assert.equal(a[0].pct, 20);
  assert.equal(alerts([{ ...m, previous_price: 150 }], {}, today).length, 0);
  const cc = cancelCandidates([m], {}, today, new Set(['a']));
  assert.deepEqual(cc[0].reasons, ['price', 'notWorth']);
  assert.equal(cc[0].yearlyCost, 1440);
});

test('groupStats', () => {
  const rows = [
    { kind: 'charge', amount: '100', currency: 'EGP', occurred_at: '2026-01-05T10:00:00Z' },
    { kind: 'charge', amount: '120', currency: 'EGP', occurred_at: '2026-02-05T10:00:00Z' },
    { kind: 'refund', amount: '20', currency: 'EGP', occurred_at: '2026-02-06T10:00:00Z' },
    { kind: 'declined', amount: '120', currency: 'EGP', occurred_at: '2026-03-05T10:00:00Z' },
    { kind: 'charge', amount: '5', currency: 'USD', occurred_at: '2026-01-07T10:00:00Z' }];
  const s = groupStats(rows.slice().reverse());
  assert.deepEqual(s.total, { EGP: 200, USD: 5 });
  assert.equal(s.history.length, 1);
  assert.deepEqual(groupStats([]), { total: {}, history: [] });
});
