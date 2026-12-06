import { describe, expect, it } from 'vitest';
import { currencyView, kpiView, pickMonth } from './overviewKpiView';
import type { MonthlyTotals, Rate } from '../types/domain';

const row = (o: Partial<MonthlyTotals>) => o as MonthlyTotals;
const rate = (o: Partial<Rate>) => o as Rate;

describe('pickMonth', () => {
  it('uses the asked month when it has data', () => {
    // Arrange / Act
    const m = pickMonth(['2026-01', '2026-02'], '2026-01', '2026-02');
    // Assert
    expect(m).toBe('2026-01');
  });
  it('falls back to the newest month when the current one has no data', () => {
    // Arrange / Act
    const m = pickMonth(['2026-01', '2026-02'], undefined, '2026-05');
    // Assert
    expect(m).toBe('2026-02');
  });
});

describe('currencyView', () => {
  it('flags a missing USD rate', () => {
    // Arrange / Act
    const v = currencyView('USD', [], '2026-02');
    // Assert
    expect(v.notice).toBe('missing');
  });
  it('flags an estimated USD rate', () => {
    // Arrange / Act
    const v = currencyView('USD', [rate({ month: '2026-02', egp_per_usd: 50, estimated: true, rate_month: '2026-01' })], '2026-02');
    // Assert
    expect(v.notice).toBe('estimated');
  });
});

describe('kpiView', () => {
  it('converts amounts to USD but not the count', () => {
    // Arrange
    const cur = currencyView('USD', [rate({ month: '2026-02', egp_per_usd: 50, estimated: false, rate_month: '2026-02' })], '2026-02');
    const r = row({ month: '2026-02', salary_egp: 1000, spent_egp: 500, tx_count: 4, subscriptions_egp: 100, installments_egp: 0 });
    // Act
    const v = kpiView(r, null, '2026-02', '2026-03-05', cur);
    // Assert
    expect([v.salary, v.perDay, v.txCount, v.fixed]).toEqual([20, 500 / 28 / 50, 4, 2]);
  });
});
