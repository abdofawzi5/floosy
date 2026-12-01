// 226: unusual spending lines (made-up rows).
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNUSUAL, unusualLines } from '../screens/unusual-calc.js';

const cats = [{ id: 'eat', type: 'expense' }, { id: 'fun', type: 'expense' }, { id: 'loan', type: 'installment' }, { id: 'uncategorised', type: 'expense' }];
const r = (d, category_id, spend_amount) => ({ occurred_at: `${d}T10:00:00Z`, category_id, spend_amount });
const lines = (rows, day = 18, closed = false) => unusualLines(rows, '2026-11', day, cats, closed);
// Proposal example: by day 18, Aug 1750, Sep 1900, Oct 2300 -> usual 1900; this month 3420.
const base = [r('2026-08-05', 'eat', 1750), r('2026-09-05', 'eat', 1900), r('2026-10-05', 'eat', 2300)];
const hit = [...base, r('2026-11-03', 'eat', 3420)];

test('proposal example', () => {
  assert.deepEqual(lines(hit), [{ category_id: 'eat', cur: 3420, usual: 1900, day: 18, closed: false }]);
  assert.equal(UNUSUAL.maxLines, 2);
});
test('day < 7, one month of history, below ratio or extra: none', () => {
  assert.equal(lines(hit, 6).length, 0);
  assert.equal(lines([r('2026-10-05', 'eat', 500), r('2026-11-03', 'eat', 3420)]).length, 0);
  assert.equal(lines([...base, r('2026-11-03', 'eat', 2800)]).length, 0); // < 1.5x
  assert.equal(lines([r('2026-08-05', 'eat', 100), r('2026-09-05', 'eat', 100), r('2026-10-05', 'eat', 100), r('2026-11-03', 'eat', 900)]).length, 0); // < 1000 extra
});
test('a zero month inside the 3 counts as 0 for the median', () => {
  const rows = [r('2026-09-05', 'eat', 500), r('2026-10-05', 'eat', 600), r('2026-11-03', 'eat', 2000)];
  assert.deepEqual(lines(rows)[0], { category_id: 'eat', cur: 2000, usual: 500, day: 18, closed: false });
});
test('only spend up to the day counts; later days ignored', () => {
  assert.equal(lines([...base, r('2026-11-03', 'eat', 1000), r('2026-11-25', 'eat', 9000)]).length, 0);
});
test('closed month compares whole months', () => {
  const rows = [r('2026-08-05', 'eat', 1000), r('2026-09-05', 'eat', 1000), r('2026-10-25', 'eat', 1000), r('2026-11-28', 'eat', 3000)];
  assert.equal(lines(rows, 18).length, 0);
  assert.deepEqual(lines(rows, 30, true), [{ category_id: 'eat', cur: 3000, usual: 1000, day: 30, closed: true }]);
});
test('pending USD, installment and uncategorised rows are left out', () => {
  assert.equal(lines([...base, r('2026-11-03', 'eat', 1000), r('2026-11-04', 'eat', null)]).length, 0);
  const inst = [r('2026-08-05', 'loan', 100), r('2026-09-05', 'loan', 100), r('2026-11-03', 'loan', 5000), r('2026-08-05', 'uncategorised', 100), r('2026-09-05', 'uncategorised', 100), r('2026-11-03', 'uncategorised', 5000)];
  assert.equal(lines(inst).length, 0);
});
test('cap of 2, biggest extra first, ties by id', () => {
  const mk = (id, cur) => [r('2026-08-05', id, 100), r('2026-09-05', id, 100), r('2026-10-05', id, 100), r('2026-11-03', id, cur)];
  const out = lines([...mk('fun', 3000), ...mk('eat', 3000), ...mk('zzz', 2500)], 18);
  assert.deepEqual(out.map(l => l.category_id), ['eat', 'fun']);
  assert.equal(lines([...mk('zzz', 9000), ...mk('eat', 3000), ...mk('fun', 3000)])[0].category_id, 'zzz');
});
test('amounts as strings and USD rows with a rate (spend_amount is already EGP) count; mixed with pending', () => {
  const rows = [r('2026-08-05', 'eat', '1000.50'), { ...r('2026-09-05', 'eat', 1000), currency: 'USD' }, r('2026-10-05', 'eat', 1000),
    r('2026-11-03', 'eat', '2000.25'), { ...r('2026-11-04', 'eat', 1500), currency: 'USD' }, { ...r('2026-11-05', 'eat', null), currency: 'USD' }];
  assert.deepEqual(lines(rows), [{ category_id: 'eat', cur: 3500.25, usual: 1000, day: 18, closed: false }]);
});
test('no rows, and rows with no category: none', () => {
  assert.deepEqual(lines([]), []);
  assert.deepEqual(lines([r('2026-11-03', null, 5000)]), []);
});
test('exactly 1.5x and exactly 1000 extra shows; just under does not', () => {
  const mk = (usual, cur) => [r('2026-08-05', 'eat', usual), r('2026-09-05', 'eat', usual), r('2026-10-05', 'eat', usual), r('2026-11-03', 'eat', cur)];
  assert.equal(lines(mk(2000, 3000)).length, 1);
  assert.equal(lines(mk(2000, 2999.99)).length, 0);
  assert.equal(lines(mk(100, 1099)).length, 0); // >= 1.5x but extra 999
});
