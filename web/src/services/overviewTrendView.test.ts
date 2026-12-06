import { describe, expect, it } from 'vitest';
import { monthsView, paceView } from './overviewTrendView';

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

  it('current month: forecast points continue on the straight pace line to month end', () => {
    // Arrange / Act
    const v = paceView(rows, '2026-02', '2026-02-04', 1);
    // Assert
    expect(v.days.at(-1)).toEqual({ day: 28, run: 150 / 4 * 28, that: 0, forecast: true });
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
