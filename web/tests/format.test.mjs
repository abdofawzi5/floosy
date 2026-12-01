import test from 'node:test';
import assert from 'node:assert/strict';
import { money, prevMonth, cairoNoon, largestRemainder, rate, monthLabel } from '../format.js';

test('prevMonth crosses January', () => {
  assert.equal(prevMonth('2026-01'), '2025-12');
  assert.equal(prevMonth('2026-03'), '2026-02');
  assert.equal(prevMonth('2026-12'), '2026-11');
});

test('cairoNoon: winter UTC+2, summer UTC+3', () => {
  assert.equal(cairoNoon('2026-01-15'), '2026-01-15T10:00:00.000Z');
  assert.equal(cairoNoon('2026-07-15'), '2026-07-15T09:00:00.000Z');
});

test('money EN/AR, EGP/USD, Western digits', () => {
  assert.equal(money(1234.5, 'EGP', 'en'), 'EGP 1,234.50');
  assert.equal(money(1234.5, 'EGP', 'ar'), '1,234.50 ج.م');
  assert.equal(money(9.99, 'USD', 'en'), 'USD 9.99');
  assert.equal(money(9.99, 'USD', 'ar'), '9.99 دولار');
  assert.equal(money(-5, 'EGP', 'en'), 'EGP −5.00');
  assert.equal(money(5, 'EGP', 'en', { sign: true }), 'EGP +5.00');
  assert.equal(money(0, 'EGP', 'en', { sign: true }), 'EGP +0.00');
  assert.equal(money(5, 'bad!', 'en'), 'EGP 5.00'); // invalid currency falls back
  assert.equal(money(5, 'aed', 'ar'), '5.00 AED');
  assert.doesNotMatch(money(1234567.891, 'EGP', 'ar'), /[٠-٩]/);
});

test('rate and monthLabel use Western digits', () => {
  assert.equal(rate(50.123), '50.12');
  assert.doesNotMatch(monthLabel('2026-11', 'ar'), /[٠-٩]/);
});

test('largestRemainder sums to 100', () => {
  const sum = a => a.reduce((x, y) => x + y, 0);
  assert.deepEqual(largestRemainder([1, 1, 1]), [34, 33, 33]); // tie -> earlier item
  assert.equal(sum(largestRemainder([1, 1, 1])), 100);
  assert.deepEqual(largestRemainder([7]), [100]);
  assert.deepEqual(largestRemainder([0, 0, 0]), [0, 0, 0]);
  assert.deepEqual(largestRemainder([]), []);
  assert.deepEqual(largestRemainder([50, 0, 50]), [50, 0, 50]);
  for (const v of [[3, 3, 3, 1], [1, 2, 3, 4, 5, 6, 7], [0.1, 0.2, 0.7]]) assert.equal(sum(largestRemainder(v)), 100);
});

test('dayLabel adds the year only outside the Cairo current year', async () => {
  const { dayLabel, cairoToday } = await import('../format.js');
  const thisYear = cairoToday().slice(0, 4);
  assert.match(dayLabel(`${thisYear}-01-05`), /^[A-Z][a-z]{2},? 5 Jan$/);
  assert.match(dayLabel('2001-08-09'), /^[A-Z][a-z]{2},? 9 Aug 2001$/);
  assert.match(dayLabel('2001-08-09', 'ar'), /2001/);
});
