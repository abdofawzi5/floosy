import { feeMonths } from './feesCalc';

const rows = [
  { month: '2026-11', fees_egp: 20, fee_count: 2 },
  { month: '2026-09', fees_egp: 40, fee_count: 4 },
  { month: '2026-01', fees_egp: 999, fee_count: 9 }, // outside the 6-month window
];

test('feeMonths lists the last 6 months oldest first, crossing the year', () => {
  // Arrange
  const cur = '2026-11';

  // Act
  const s = feeMonths(rows, cur);

  // Assert
  expect(s.months.map((m) => m.month)).toEqual(['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11']);
});

test('feeMonths in January reaches back into the previous year', () => {
  // Arrange
  const cur = '2026-01';

  // Act
  const s = feeMonths([], cur);

  // Assert
  expect(s.months[0]?.month).toBe('2025-08');
});

test('feeMonths sums total and count over the window only', () => {
  // Arrange
  const cur = '2026-11';

  // Act
  const s = feeMonths(rows, cur);

  // Assert
  expect([s.total, s.count]).toEqual([60, 6]);
});

test('feeMonths bar width is relative to the biggest month', () => {
  // Arrange
  const cur = '2026-11';

  // Act
  const s = feeMonths(rows, cur);

  // Assert
  expect(s.months.filter((m) => m.total > 0).map((m) => m.pct)).toEqual([100, 50]);
});

test('feeMonths with no data has zero widths', () => {
  // Arrange
  const input: typeof rows = [];

  // Act
  const s = feeMonths(input, '2026-11');

  // Assert
  expect(s.months.every((m) => m.pct === 0)).toBe(true);
});

test('feeMonths cur is the current month', () => {
  // Arrange
  const cur = '2026-11';

  // Act
  const s = feeMonths(rows, cur);

  // Assert
  expect(s.cur).toEqual({ month: '2026-11', total: 20, count: 2, pct: 50 });
});

test('feeMonths treats null columns as 0', () => {
  // Arrange
  const input = [{ month: '2026-11', fees_egp: null, fee_count: null }];

  // Act
  const s = feeMonths(input, '2026-11');

  // Assert
  expect(s.cur.total).toBe(0);
});
