import type { Category } from '../types/domain';
import { breakdown, isSpending } from './breakdownCalc';

type Row = { spend_amount: number | null; tag_ids: string[]; category_id: string };
const tags = (r: Row) => r.tag_ids;
const rows: Row[] = [
  { spend_amount: 100, tag_ids: ['food', 'trip'], category_id: 'dining' },
  { spend_amount: 40, tag_ids: ['food'], category_id: 'dining' },
  { spend_amount: -10, tag_ids: ['food'], category_id: 'dining' }, // refund
  { spend_amount: null, tag_ids: ['food'], category_id: 'dining' }, // pending foreign row
  { spend_amount: 5, tag_ids: [], category_id: 'dining' }, // untagged
];

test('breakdown sums per key: multi-key rows count in each, refunds reduce, pending skipped', () => {
  // Arrange
  const input = rows;

  // Act
  const b = breakdown(input, tags);

  // Assert
  expect(b).toEqual([
    { id: 'food', spent: 130, count: 3 },
    { id: 'trip', spent: 100, count: 1 },
  ]);
});

test('breakdown skips rows with no keys', () => {
  // Arrange
  const keysOf = () => [];

  // Act
  const b = breakdown(rows, keysOf);

  // Assert
  expect(b).toEqual([]);
});

test('breakdown drops keys that net to zero or below', () => {
  // Arrange
  const refundOnly: Row[] = [{ spend_amount: -30, tag_ids: ['x'], category_id: 'c' }];

  // Act
  const b = breakdown(refundOnly, tags);

  // Assert
  expect(b).toEqual([]);
});

test('breakdown ignores duplicate keys on one row', () => {
  // Arrange
  const dup: Row[] = [{ spend_amount: 10, tag_ids: ['a', 'a'], category_id: 'c' }];

  // Act
  const b = breakdown(dup, tags);

  // Assert
  expect(b).toEqual([{ id: 'a', spent: 10, count: 1 }]);
});

test('breakdown sorts largest first', () => {
  // Arrange
  const input: Row[] = [{ spend_amount: 5, tag_ids: ['small'], category_id: 'c' }, { spend_amount: 50, tag_ids: ['big'], category_id: 'c' }];

  // Act
  const b = breakdown(input, tags);

  // Assert
  expect(b.map((k) => k.id)).toEqual(['big', 'small']);
});

test('breakdown skips a zero amount', () => {
  // Arrange
  const input: Row[] = [{ spend_amount: 0, tag_ids: ['a'], category_id: 'c' }];

  // Act
  const b = breakdown(input, tags);

  // Assert
  expect(b).toEqual([]);
});

const cats = new Map<string, Pick<Category, 'type'>>([
  ['dining', { type: 'expense' }],
  ['plan', { type: 'installment' }],
  ['salary', { type: 'income' }],
  ['xfer', { type: 'transfer' }],
]);

test.each([
  ['expense', { spend_amount: 10, category_id: 'dining' }, true],
  ['refund on an installment', { spend_amount: -10, category_id: 'plan' }, true],
  ['pending foreign row (null amount)', { spend_amount: null, category_id: 'dining' }, false],
  ['zero amount', { spend_amount: 0, category_id: 'dining' }, false],
  ['income', { spend_amount: 10, category_id: 'salary' }, false],
  ['transfer', { spend_amount: 10, category_id: 'xfer' }, false],
  ['tagged xfer_out', { spend_amount: 10, category_id: 'xfer', kind: 'xfer_out' }, true],
  ['xfer_out zero amount', { spend_amount: 0, category_id: 'xfer', kind: 'xfer_out' }, false],
  ['xfer_out null amount', { spend_amount: null, category_id: 'xfer', kind: 'xfer_out' }, false],
  ['income charge', { spend_amount: 10, category_id: 'salary', kind: 'charge' }, false],
  ['unknown category', { spend_amount: 10, category_id: 'missing' }, false],
  ['no category', { spend_amount: 10, category_id: null }, false],
])('isSpending: %s is %s', (_name, row, expected) => {
  // Arrange
  // (row from the table)

  // Act
  const result = isSpending(row as never, cats);

  // Assert
  expect(result).toBe(expected);
});
