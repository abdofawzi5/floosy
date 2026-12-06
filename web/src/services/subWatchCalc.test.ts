import type { Subscription } from '../types/domain';
import { alerts, cancelCandidates, returned } from './subWatchCalc';

const today = '2026-11-20';
const m: Pick<Subscription, 'id' | 'cycle' | 'amount' | 'previous_price' | 'first_charge' | 'last_charge' | 'charges'> =
  { id: 'a', cycle: 'Monthly', amount: 120, previous_price: 100, first_charge: '2026-01-05', last_charge: '2026-11-05', charges: 11 };

describe('returned', () => {
  test('a gap under 1.5 cycles is not a return', () => {
    // Arrange
    const dates = ['2026-01-01', '2026-02-01', '2026-03-17'];
    // Act
    const r = returned(dates, 'Monthly');
    // Assert
    expect(r).toBeNull();
  });

  test('a gap over 1.5 cycles returns the date', () => {
    // Arrange
    const dates = ['2026-01-01', '2026-02-01', '2026-03-20'];
    // Act
    const r = returned(dates, 'Monthly');
    // Assert
    expect(r?.on).toBe('2026-03-20');
  });

  test('no dates is not a return', () => {
    // Arrange
    const dates = undefined;
    // Act
    const r = returned(dates, 'Monthly');
    // Assert
    expect(r).toBeNull();
  });
});

describe('alerts', () => {
  test('a recent price rise gives a price alert', () => {
    // Arrange
    const subs = [m];
    // Act
    const a = alerts(subs, {}, today);
    // Assert
    expect(a.map(x => x.type)).toEqual(['price']);
  });

  test('the price alert carries the percent rise', () => {
    // Arrange
    const subs = [m];
    // Act
    const a = alerts(subs, {}, today);
    // Assert
    expect(a[0]?.pct).toBe(20);
  });

  test('a price drop gives no alert', () => {
    // Arrange
    const subs = [{ ...m, previous_price: 150 }];
    // Act
    const a = alerts(subs, {}, today);
    // Assert
    expect(a).toHaveLength(0);
  });
});

describe('cancelCandidates', () => {
  const cc = cancelCandidates([m], {}, today, new Set(['a']));

  test('lists the reasons: price rise and not worth it', () => {
    // Arrange
    const result = cc;
    // Act
    const reasons = result[0]?.reasons;
    // Assert
    expect(reasons).toEqual(['price', 'notWorth']);
  });

  test('a monthly price counts 12 times a year', () => {
    // Arrange
    const result = cc;
    // Act
    const cost = result[0]?.yearlyCost;
    // Assert
    expect(cost).toBe(1440);
  });
});
