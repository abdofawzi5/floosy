import { describe, expect, it } from 'vitest';
import { heroView } from './overviewHeroView';

const row = { month: '2026-02', spent_egp: 400, salary_egp: 1000 };
const prev = { month: '2026-01', spent_egp: 500 };
const base = { row, prev, month: '2026-02', today: '2026-03-05', k: 1, fc: null, ren: null, nameOf: (id: string) => id };

describe('heroView', () => {
  it('works out what is left after spending', () => {
    // Arrange / Act
    const v = heroView(base);
    // Assert
    expect(v.net).toBe(600);
  });

  it('gives the change against the previous month in whole percent', () => {
    // Arrange / Act
    const v = heroView(base);
    // Assert
    expect(v.change).toBe(-20);
  });

  it('has no meter when no salary was seen', () => {
    // Arrange / Act
    const v = heroView({ ...base, row: { ...row, salary_egp: 0 } });
    // Assert
    expect(v.meter).toBeNull();
  });

  it('converts amounts but not day counts', () => {
    // Arrange / Act
    const v = heroView({ ...base, k: 0.5 });
    // Assert
    expect([v.spent, v.dim]).toEqual([200, 28]);
  });

  it('names a renewal by its link, else by the merchant', () => {
    // Arrange
    const ren = { egp: 10, pendingUsd: 0, items: [{ id: 'm1', linkName: 'Plan', amount: 10, currency: 'EGP', egp: 10 }, { id: 'm2', linkName: null, amount: 5, currency: 'EGP', egp: 5 }] };
    const fc = { value: 500, rate: 10, earlyPace: false, parts: { spent: 400, toCome: 15, rest: 85, daysLeft: 8 } };
    // Act
    const v = heroView({ ...base, today: '2026-02-20', fc, ren, nameOf: () => 'Shop' });
    // Assert
    expect(v.forecast?.names).toEqual(['Plan', 'Shop']);
  });
});
