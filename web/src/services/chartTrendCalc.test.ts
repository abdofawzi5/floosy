import { cumulative, dayTicks, monthValues, niceMax, paceLine } from './chartTrendCalc';

const days = [{ day: 1, spent_egp: 10 }, { day: 2, spent_egp: 0 }, { day: 3, spent_egp: 5 }, { day: 4, spent_egp: 99 }];

test('cumulative has a leading 0 and one entry per day', () => {
  // Arrange
  const today = null;

  // Act
  const c = cumulative(days, 4, today);

  // Assert
  expect(c).toHaveLength(5);
});

test('cumulative of a closed month ends at the month total', () => {
  // Arrange
  const today = null;

  // Act
  const c = cumulative(days, 4, today);

  // Assert
  expect(c[4]).toBe(114);
});

test('cumulative with today past the end counts as a closed month', () => {
  // Arrange
  const today = 99;

  // Act
  const c = cumulative(days, 4, today);

  // Assert
  expect(c[4]).toBe(114);
});

test('cumulative stops at today', () => {
  // Arrange
  const today = 3;

  // Act
  const c = cumulative(days, 4, today);

  // Assert
  expect(c[3]).toBe(15);
});

test('cumulative on day 0 is just [0]', () => {
  // Arrange
  const today = 0;

  // Act
  const c = cumulative(days, 4, today);

  // Assert
  expect(c).toEqual([0]);
});

test('cumulative counts missing days as 0', () => {
  // Arrange
  const noDays: { day: number; spent_egp: number | null }[] = [];

  // Act
  const c = cumulative(noDays, 3, null);

  // Assert
  expect(c[3]).toBe(0);
});

test('cumulative treats a null amount as 0', () => {
  // Arrange
  const input = [{ day: 1, spent_egp: null }, { day: 2, spent_egp: 4 }];

  // Act
  const c = cumulative(input, 2, null);

  // Assert
  expect(c).toEqual([0, 0, 4]);
});

test('paceLine projects from today to the month end on the straight line', () => {
  // Arrange
  const cum = cumulative(days, 4, 3);

  // Act
  const line = paceLine(cum, 4);

  // Assert
  expect(line).toEqual({ from: 3, to: 4, end: 20 });
});

test('paceLine of a closed month is null', () => {
  // Arrange
  const cum = cumulative(days, 4, null);

  // Act
  const line = paceLine(cum, 4);

  // Assert
  expect(line).toBeNull();
});

test('paceLine on day 0 is null', () => {
  // Arrange
  const cum = [0];

  // Act
  const line = paceLine(cum, 4);

  // Assert
  expect(line).toBeNull();
});

test('niceMax of no values is 1 step of 1', () => {
  // Arrange
  const values: number[] = [];

  // Act
  const result = niceMax(values);

  // Assert
  expect(result).toEqual({ step: 1, max: 1 });
});

test.each([
  [8316, 10000],
  [7020, 8000],
])('niceMax([%i]).max is %i', (v, expected) => {
  // Arrange
  // (value from the table)

  // Act
  const { max } = niceMax([v]);

  // Assert
  expect(max).toBe(expected);
});

test('dayTicks ends on the last day', () => {
  // Arrange
  const daysInMonth = 31;

  // Act
  const ticks = dayTicks(daysInMonth);

  // Assert
  expect(ticks).toEqual([1, 8, 15, 22, 31]);
});

test('monthValues in USD divides by the rate and gives null with no rate', () => {
  // Arrange
  const months = [{ month: 'a', spent_egp: 100, rate: 50 }, { month: 'b', spent_egp: 100, rate: null }];

  // Act
  const v = monthValues(months, true, (m) => m === 'a');

  // Assert
  expect(v).toEqual([{ month: 'a', v: 2, est: true }, { month: 'b', v: null, est: false }]);
});

test('monthValues in EGP keeps the amount and reads a string amount', () => {
  // Arrange
  const months = [{ month: 'a', spent_egp: '7', rate: null }];

  // Act
  const v = monthValues(months, false, () => true);

  // Assert
  expect(v[0]?.v).toBe(7);
});

test('monthValues in EGP never marks a month as estimated', () => {
  // Arrange
  const months = [{ month: 'a', spent_egp: 7, rate: null }];

  // Act
  const v = monthValues(months, false, () => true);

  // Assert
  expect(v[0]?.est).toBe(false);
});
