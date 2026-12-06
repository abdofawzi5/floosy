import { afterEach } from 'vitest';
import { cairoNoon, cairoMonth, dateWithYear, dayLabel, largestRemainder, money, monthLabel, prevMonth, rate } from './format';

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const ARABIC_DIGITS = /[٠-٩]/;

afterEach(() => { vi.useRealTimers(); });

test.each([
  ['2026-01', '2025-12'],
  ['2026-03', '2026-02'],
  ['2026-12', '2026-11'],
])('prevMonth(%s) is %s', (input, expected) => {
  // Arrange
  // (input from the table)

  // Act
  const result = prevMonth(input);

  // Assert
  expect(result).toBe(expected);
});

test.each([
  ['2026-01-15', '2026-01-15T10:00:00.000Z'], // winter UTC+2
  ['2026-07-15', '2026-07-15T09:00:00.000Z'], // summer UTC+3
])('cairoNoon(%s) is %s', (day, expected) => {
  // Arrange
  // (day from the table)

  // Act
  const result = cairoNoon(day);

  // Assert
  expect(result).toBe(expected);
});

test('cairoMonth uses the Cairo calendar, not UTC', () => {
  // Arrange
  const lateOnLastDayUtc = '2026-10-31T22:30:00Z'; // already 1 Nov in Cairo

  // Act
  const month = cairoMonth(lateOnLastDayUtc);

  // Assert
  expect(month).toBe('2026-11');
});

test.each([
  ['EN EGP', [1234.5, 'EGP', 'en'] as const, 'EGP 1,234.50'],
  ['AR EGP', [1234.5, 'EGP', 'ar'] as const, '1,234.50 ج.م'],
  ['EN USD', [9.99, 'USD', 'en'] as const, 'USD 9.99'],
  ['AR USD', [9.99, 'USD', 'ar'] as const, '9.99 دولار'],
  ['negative uses a real minus', [-5, 'EGP', 'en'] as const, 'EGP −5.00'],
  ['invalid currency falls back to EGP', [5, 'bad!', 'en'] as const, 'EGP 5.00'],
  ['other AR code is upper-cased', [5, 'aed', 'ar'] as const, '5.00 AED'],
])('money: %s', (_name, [amount, currency, lang], expected) => {
  // Arrange
  // (args from the table)

  // Act
  const result = money(amount, currency, lang);

  // Assert
  expect(result).toBe(expected);
});

test('money with sign adds + to a positive amount', () => {
  // Arrange
  const amount = 5;

  // Act
  const result = money(amount, 'EGP', 'en', { sign: true });

  // Assert
  expect(result).toBe('EGP +5.00');
});

test('money with sign shows +0.00 for zero', () => {
  // Arrange
  const amount = 0;

  // Act
  const result = money(amount, 'EGP', 'en', { sign: true });

  // Assert
  expect(result).toBe('EGP +0.00');
});

test('money in Arabic keeps Western digits', () => {
  // Arrange
  const amount = 1234567.891;

  // Act
  const result = money(amount, 'EGP', 'ar');

  // Assert
  expect(result).not.toMatch(ARABIC_DIGITS);
});

test('money keeps the number left-to-right neutral: the digits string is the same in EN and AR', () => {
  // Arrange
  const amount = 1234.5;

  // Act
  const ar = money(amount, 'EGP', 'ar');

  // Assert
  expect(ar).toContain('1,234.50');
});

test('rate rounds to 2 decimals', () => {
  // Arrange
  const value = 50.123;

  // Act
  const result = rate(value);

  // Assert
  expect(result).toBe('50.12');
});

test('monthLabel in Arabic uses Western digits', () => {
  // Arrange
  const month = '2026-11';

  // Act
  const label = monthLabel(month, 'ar');

  // Assert
  expect(label).not.toMatch(ARABIC_DIGITS);
});

test('monthLabel in English names the month and year', () => {
  // Arrange
  const month = '2026-11';

  // Act
  const label = monthLabel(month, 'en');

  // Assert
  expect(label).toBe('November 2026');
});

test.each([
  ['equal shares: tie goes to the earlier item', [1, 1, 1], [34, 33, 33]],
  ['single value', [7], [100]],
  ['all zeros', [0, 0, 0], [0, 0, 0]],
  ['empty', [], []],
  ['zero between equal shares', [50, 0, 50], [50, 0, 50]],
])('largestRemainder: %s', (_name, values, expected) => {
  // Arrange
  // (values from the table)

  // Act
  const result = largestRemainder(values);

  // Assert
  expect(result).toEqual(expected);
});

test.each([
  [[1, 1, 1]],
  [[3, 3, 3, 1]],
  [[1, 2, 3, 4, 5, 6, 7]],
  [[0.1, 0.2, 0.7]],
])('largestRemainder(%j) sums to exactly 100', (values) => {
  // Arrange
  // (values from the table)

  // Act
  const total = sum(largestRemainder(values));

  // Assert
  expect(total).toBe(100);
});

test('dayLabel leaves the year out in the Cairo current year', () => {
  // Arrange
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-06-15T09:00:00Z'));

  // Act
  const label = dayLabel('2026-01-05');

  // Assert
  expect(label).toMatch(/^[A-Z][a-z]{2},? 5 Jan$/);
});

test('dayLabel adds the year outside the current year', () => {
  // Arrange
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-06-15T09:00:00Z'));

  // Act
  const label = dayLabel('2001-08-09');

  // Assert
  expect(label).toMatch(/^[A-Z][a-z]{2},? 9 Aug 2001$/);
});

test('dayLabel in Arabic shows the year with Western digits', () => {
  // Arrange
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-06-15T09:00:00Z'));

  // Act
  const label = dayLabel('2001-08-09', 'ar');

  // Assert
  expect(label).toContain('2001');
});

test('dayLabel says Today for the Cairo current day', () => {
  // Arrange
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-06-15T09:00:00Z'));

  // Act
  const label = dayLabel('2026-06-15');

  // Assert
  expect(label).toBe('Today');
});

test('dayLabel says Yesterday across a month boundary', () => {
  // Arrange
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-07-01T09:00:00Z'));

  // Act
  const label = dayLabel('2026-06-30');

  // Assert
  expect(label).toBe('Yesterday');
});

test('dayLabel uses the Cairo day: 22:30Z is already tomorrow in Cairo', () => {
  // Arrange
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-06-15T22:30:00Z')); // 16 Jun in Cairo

  // Act
  const label = dayLabel('2026-06-16');

  // Assert
  expect(label).toBe('Today');
});

test.each([
  ['en', '2026-08-18', '18 Aug'],
  ['en', '2024-08-18', '18 Aug 2024'],
  ['ar', '2026-08-18', '18 أغسطس'],
  ['ar', '2024-08-18', '18 أغسطس 2024'],
] as const)('dateWithYear(%s, %s) is %s', (lang, day, expected) => {
  // Arrange
  const today = '2026-12-06';

  // Act
  const result = dateWithYear(day, lang, today);

  // Assert
  expect(result).toBe(expected);
});
