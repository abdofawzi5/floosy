import { describe, expect, it } from 'vitest';
import { detailView } from './overviewDetailView';

const row = { month: '2026-02', card_egp: 100, foreign_egp: 50, foreign_count: 1 };

describe('detailView', () => {
  it('says "dollar purchases" only when every foreign charge is in USD', () => {
    // Arrange / Act
    const v = detailView(row, [{ occurred_at: '2026-02-01T10:00:00Z', spend_amount: 50, currency: 'USD' }], 1);
    // Assert
    expect(v.allUsd).toBe(true);
  });

  it('does not say it when another currency appears', () => {
    // Arrange / Act
    const v = detailView(row, [{ occurred_at: '2026-02-01T10:00:00Z', spend_amount: 50, currency: 'EUR' }], 1);
    // Assert
    expect(v.allUsd).toBe(false);
  });

  it('converts amounts with the factor', () => {
    // Arrange / Act
    const v = detailView(row, [], 0.5);
    // Assert
    expect(v.card).toBe(50);
  });
});
