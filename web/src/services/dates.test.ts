import { rangeError, rangePresets, validDay } from './dates';

test.each([
  ['2026-02-28', true],
  ['2028-02-29', true],
  ['2026-02-29', false],
  ['26-01-01', false],
  ['', false],
])('validDay(%j) is %s', (d, expected) => {
  // Arrange
  // (day from the table)

  // Act
  const result = validDay(d);

  // Assert
  expect(result).toBe(expected);
});

test('validDay rejects month 13 without throwing', () => {
  // Arrange
  const d = '2026-13-01';

  // Act
  const result = validDay(d);

  // Assert
  expect(result).toBe(false);
});

test('validDay accepts undefined as not valid', () => {
  // Arrange
  const d = undefined;

  // Act
  const result = validDay(d);

  // Assert
  expect(result).toBe(false);
});

test.each([
  ['both empty is no range', '', '', ''],
  ['only one end', '2026-11-01', '', 'both'],
  ['bad day', '2026-11-31', '2026-12-01', 'invalid'],
  ['until before since', '2026-11-10', '2026-11-01', 'order'],
  ['same day is fine', '2026-11-10', '2026-11-10', ''],
])('rangeError: %s', (_name, since, until, expected) => {
  // Arrange
  // (args from the table)

  // Act
  const result = rangeError(since, until);

  // Assert
  expect(result).toBe(expected);
});

const names = { month: 'M', last: 'L', three: 'T', year: 'Y' };
const presetRange = (value: string, today: string) => rangePresets(today, names).find((p) => p.value === value)?.range();

test.each([
  ['month', '2026-11-14', { from: '2026-11-01', to: '2026-11-14' }],
  ['last', '2026-11-14', { from: '2026-10-01', to: '2026-10-31' }],
  ['last', '2026-01-14', { from: '2025-12-01', to: '2025-12-31' }],
  ['three', '2026-11-14', { from: '2026-09-01', to: '2026-11-14' }],
  ['three', '2026-02-10', { from: '2025-12-01', to: '2026-02-10' }],
  ['year', '2026-11-14', { from: '2026-01-01', to: '2026-11-14' }],
])('rangePresets %s on %s', (value, today, expected) => {
  // Arrange
  // (args from the table)

  // Act
  const range = presetRange(value, today);

  // Assert
  expect(range).toEqual(expected);
});
