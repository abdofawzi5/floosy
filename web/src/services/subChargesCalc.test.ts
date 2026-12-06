import { describe, expect, it } from 'vitest';
import { totalsByCurrency } from './subChargesCalc';

describe('totalsByCurrency', () => {
  it('sums per currency, EGP first, and skips declined rows', () => {
    // Arrange
    const rows = [
      { kind: 'charge', currency: 'USD', amount: 5 }, { kind: 'charge', currency: 'EGP', amount: 10 },
      { kind: 'charge', currency: 'EGP', amount: 20 }, { kind: 'declined', currency: 'EGP', amount: 99 },
    ];

    // Act
    const totals = totalsByCurrency(rows);

    // Assert
    expect(totals).toEqual([['EGP', 30], ['USD', 5]]);
  });
});
