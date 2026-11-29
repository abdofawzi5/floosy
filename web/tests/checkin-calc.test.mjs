import test from 'node:test';
import assert from 'node:assert/strict';
import { weekWindow, cardOrder, streak, summary } from '../screens/checkin-calc.js';

test('weekWindow: Saturday..Friday, due from Friday', () => {
  assert.deepEqual(weekWindow('2026-11-27'), { start: '2026-11-21', end: '2026-11-27', next: '2026-12-04' }); // Friday
  assert.equal(weekWindow('2026-11-28').end, '2026-11-27'); // Saturday
  assert.equal(weekWindow('2026-11-26').end, '2026-11-20'); // Thursday = old week
  assert.equal(weekWindow('2026-11-29').start, '2026-11-21'); // Sunday
  assert.equal(weekWindow('2027-01-01').end, '2027-01-01'); // Friday across year
  assert.equal(weekWindow('2026-12-30').end, '2026-12-25');
});

test('cardOrder: spend kinds only, uncategorised first, largest first', () => {
  const rows = [{ id: 1, kind: 'charge', category_id: 'food', amount_egp: 50 }, { id: 2, kind: 'atm', category_id: 'cash', amount_egp: 900 },
    { id: 3, kind: 'cash_expense', category_id: 'uncategorised', amount_egp: 10 }, { id: 4, kind: 'charge', category_id: 'food', amount_egp: 80 },
    { id: 5, kind: 'refund', category_id: 'food', amount_egp: -200 }];
  assert.deepEqual(cardOrder(rows).map(r => r.id), [3, 5, 4, 1]);
  assert.deepEqual(cardOrder([]), []);
});

test('streak', () => {
  assert.equal(streak(['2026-11-14', '2026-11-07', '2026-10-24'], '2026-11-21'), 2); // open target keeps streak
  assert.equal(streak(['2026-11-21', '2026-11-14'], '2026-11-21'), 2);
  assert.equal(streak(['2026-11-07'], '2026-11-21'), 0);
  assert.equal(streak([], '2026-11-21'), 0);
});

test('summary', () => {
  const rows = [{ id: 1, kind: 'charge', amount_egp: 50, worth_it: false }, { id: 2, kind: 'refund', amount_egp: 20 },
    { id: 3, kind: 'charge', amount_egp: 5 }, { id: 4, kind: 'refund', amount_egp: 7, worth_it: false }];
  assert.deepEqual(summary(rows, { 1: 'chg', 2: 'ok', 3: 'skp' }),
    { reviewed: 2, changed: 1, skipped: 1, notWorth: 1, notWorthEgp: 50, spend: 28 });
  assert.equal(summary([], {}).spend, 0);
});
