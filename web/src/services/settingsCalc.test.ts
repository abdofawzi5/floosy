import { describe, expect, it } from 'vitest';
import { flagPatch, parseRate, rateRows } from './settingsCalc';

describe('parseRate', () => {
  it('accepts up to 4 decimals', () => {
    // Arrange
    const text = ' 49.5025 ';
    // Act
    const rate = parseRate(text);
    // Assert
    expect(rate).toBe(49.5025);
  });

  it('rejects zero', () => {
    // Arrange
    const text = '0';
    // Act
    const rate = parseRate(text);
    // Assert
    expect(rate).toBeNull();
  });

  it('rejects 5 decimals', () => {
    // Arrange
    const text = '49.12345';
    // Act
    const rate = parseRate(text);
    // Assert
    expect(rate).toBeNull();
  });
});

describe('rateRows', () => {
  it('lists the newest month first and marks an estimate', () => {
    // Arrange
    const rates = [
      { month: '2026-01', egp_per_usd: 50, estimated: false, rate_month: '2026-01' },
      { month: '2026-02', egp_per_usd: 50, estimated: true, rate_month: '2026-01' },
    ];
    const sources = new Map([['2026-01', 'manual']]);
    // Act
    const rows = rateRows(rates, sources).map((r) => `${r.month}:${r.kind}:${r.exists}`);
    // Assert
    expect(rows).toEqual(['2026-02:estimate:false', '2026-01:own:true']);
  });

  it('marks a month with no rate at all', () => {
    // Arrange
    const rates = [{ month: '2026-01', egp_per_usd: null, estimated: null, rate_month: null }];
    // Act
    const [row] = rateRows(rates, new Map());
    // Assert
    expect(row?.kind).toBe('none');
  });
});

describe('flagPatch', () => {
  it('replaces the features object and keeps the other on flags', () => {
    // Arrange
    const flags = { heatmap: true } as const;
    // Act
    const patch = flagPatch(flags, 'EGP', 'fees', true);
    // Assert
    expect(patch).toEqual({ features: { heatmap: true, fees: true } });
  });

  it('resets a USD default to EGP when usd_view goes off', () => {
    // Arrange
    const flags = { usd_view: true } as const;
    // Act
    const patch = flagPatch(flags, 'USD', 'usd_view', false);
    // Assert
    expect(patch).toEqual({ features: { usd_view: false }, default_currency: 'EGP' });
  });
});
