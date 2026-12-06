import { describe, expect, it } from 'vitest';
import { forecastFor } from './overviewForecast';

const row = { month: '2026-02', spent_egp: 1000, subscriptions_egp: 0, installments_egp: 0 };
const base = { row, prev: null, month: '2026-02', today: '2026-02-14', rates: [], subs: [], links: [], linked: [] };

describe('forecastFor', () => {
  it('projects the day-to-day pace to month end', () => {
    // Arrange / Act
    const r = forecastFor(base);
    // Assert
    expect(r?.fc.value).toBe(2000);
  });

  it('has no forecast for a closed month', () => {
    // Arrange / Act
    const r = forecastFor({ ...base, today: '2026-03-05' });
    // Assert
    expect(r).toBeNull();
  });
});
