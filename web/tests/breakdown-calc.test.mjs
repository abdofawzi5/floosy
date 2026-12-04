import test from 'node:test';
import assert from 'node:assert/strict';
import { breakdown, isSpending } from '../screens/breakdown-calc.js';

const tags = r => r.tag_ids;
const rows = [
  { spend_amount: 100, tag_ids: ['food', 'trip'], category_id: 'dining' },
  { spend_amount: 40, tag_ids: ['food'], category_id: 'dining' },
  { spend_amount: -10, tag_ids: ['food'], category_id: 'dining' }, // refund
  { spend_amount: null, tag_ids: ['food'], category_id: 'dining' }, // pending foreign row
  { spend_amount: 5, tag_ids: [], category_id: 'dining' }, // untagged
];

test('breakdown sums per key, multi-key rows count in each, refunds reduce', () => {
  const b = breakdown(rows, tags);
  assert.deepEqual(b, [
    { id: 'food', spent: 130, count: 3 },
    { id: 'trip', spent: 100, count: 1 },
  ]);
});

test('breakdown skips empty keys and keys that net to zero or below', () => {
  assert.deepEqual(breakdown(rows, () => []), []);
  const refundOnly = [{ spend_amount: -30, tag_ids: ['x'] }];
  assert.deepEqual(breakdown(refundOnly, tags), []);
});

test('breakdown ignores duplicate keys on one row', () => {
  const dup = [{ spend_amount: 10, tag_ids: ['a', 'a'] }];
  assert.deepEqual(breakdown(dup, tags), [{ id: 'a', spent: 10, count: 1 }]);
});

test('isSpending mirrors v_spending', () => {
  const cats = new Map([
    ['dining', { id: 'dining', type: 'expense' }],
    ['plan', { id: 'plan', type: 'installment' }],
    ['salary', { id: 'salary', type: 'income' }],
    ['xfer', { id: 'xfer', type: 'transfer' }],
  ]);
  assert.equal(isSpending({ spend_amount: 10, category_id: 'dining' }, cats), true);
  assert.equal(isSpending({ spend_amount: -10, category_id: 'plan' }, cats), true); // refund
  assert.equal(isSpending({ spend_amount: null, category_id: 'dining' }, cats), false);
  assert.equal(isSpending({ spend_amount: 0, category_id: 'dining' }, cats), false);
  assert.equal(isSpending({ spend_amount: 10, category_id: 'salary' }, cats), false);
  assert.equal(isSpending({ spend_amount: 10, category_id: 'xfer' }, cats), false);
  assert.equal(isSpending({ spend_amount: 10, category_id: 'missing' }, cats), false);
});
