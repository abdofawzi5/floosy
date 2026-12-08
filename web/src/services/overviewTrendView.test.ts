import { describe, expect, it } from 'vitest';
import { monthsView, monthTxHash, paceDayHash, paceView } from './overviewTrendView';

const rows = [
  { occurred_at: '2026-02-01T10:00:00Z', spend_amount: 100 },
  { occurred_at: '2026-02-03T10:00:00Z', spend_amount: 50 },
];

describe('paceView', () => {
  it('closed month: running total ends at the month total, no forecast', () => {
    // Arrange / Act
    const v = paceView(rows, '2026-02', '2026-03-05', 1);
    // Assert
    expect([v.days.length, v.total, v.end]).toEqual([28, 150, null]);
  });

  it('each bar is that day total, not the running sum', () => {
    // Arrange / Act
    const v = paceView(rows, '2026-02', '2026-03-05', 1);
    // Assert
    expect(v.days.slice(0, 3).map((d) => d.that)).toEqual([100, 0, 50]);
  });

  it('current month: days after today have no bar value and are marked future', () => {
    // Arrange / Act
    const v = paceView(rows, '2026-02', '2026-02-04', 1);
    // Assert
    expect(v.days.at(-1)).toEqual({ day: 28, run: 150, that: 0, future: true });
  });

  it('ends the forecast line at the given month-end forecast', () => {
    // Arrange / Act
    const v = paceView(rows, '2026-02', '2026-02-04', 1, 900);
    // Assert
    expect(v.end).toBe(900);
  });

  it('applies the currency factor', () => {
    // Arrange / Act
    const v = paceView(rows, '2026-02', '2026-03-05', 0.5);
    // Assert
    expect(v.total).toBe(75);
  });

  it('no spending is empty', () => {
    // Arrange / Act
    const v = paceView([], '2026-02', '2026-03-05', 1);
    // Assert
    expect(v.empty).toBe(true);
  });
});

describe('monthsView', () => {
  const totals = ['2026-01', '2026-02'].map((month, i) => ({ month, spent_egp: (i + 1) * 100 }));

  it('USD month with no rate is left out and listed', () => {
    // Arrange / Act
    const v = monthsView(totals as never, '2026-02', true, [{ month: '2026-02', egp_per_usd: 50, estimated: false } as never]);
    // Assert
    expect(v.noRate).toEqual(['2026-01']);
  });

  it('keeps only months up to the shown one', () => {
    // Arrange / Act
    const v = monthsView(totals as never, '2026-01', false, []);
    // Assert
    expect(v.values.map((x) => x.month)).toEqual(['2026-01']);
  });
});

describe('drill hashes', () => {
  it('a day opens the Report for that one day', () => {
    // Arrange / Act / Assert
    expect(paceDayHash('2026-02', 7)).toBe('#report?from=2026-02-07&to=2026-02-07');
  });

  it('a month opens Transactions for that month', () => {
    // Arrange / Act / Assert
    expect(monthTxHash('2026-02')).toBe('#transactions?month=2026-02');
  });
});
