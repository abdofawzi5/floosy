import { describe, expect, it } from 'vitest';
import { amountOf, chipOf, groupByDay, isSpend, type TxItem } from './transactionRow';

const item = (o: Partial<TxItem> = {}): TxItem => ({
  id: 'x1', source: 'sms', kind: 'charge', occurred_at: '2026-01-05T10:00:00Z', amount: 100, currency: 'EGP', description: null, merchant_id: null,
  account_id: null, amount_egp: 100, is_spend: true, category_id: null, rate_pending: false, spend_amount: 100, hidden: false, ...o,
});

describe('row amount', () => {
  it('shows a spend as a negative amount', () => {
    // Arrange
    const x = item();
    // Act
    const a = amountOf(x, isSpend(x));
    // Assert
    expect(a.amount).toBe(-100);
  });

  it('strikes a declined amount', () => {
    // Arrange
    const x = item({ kind: 'declined' });
    // Act
    const a = amountOf(x, false);
    // Assert
    expect(a.struck).toBe(true);
  });

  it('shows money in with a plus', () => {
    // Arrange
    const x = item({ kind: 'salary', is_spend: false });
    // Act
    const a = amountOf(x, false);
    // Assert
    expect(a.sign && a.amount > 0).toBe(true);
  });

  it('keeps the card currency while the rate is pending', () => {
    // Arrange
    const x = item({ currency: 'USD', rate_pending: true, amount_egp: null });
    // Act
    const a = amountOf(x, true);
    // Assert
    expect(a.currency).toBe('USD');
  });
});

describe('row chip', () => {
  it('gives declined priority over everything', () => {
    // Arrange
    const x = item({ kind: 'declined', hidden: true });
    // Act
    const c = chipOf(x, false);
    // Assert
    expect(c).toBe('declined');
  });

  it('marks a manual spend row', () => {
    // Arrange
    const x = item({ source: 'manual' });
    // Act
    const c = chipOf(x, true);
    // Assert
    expect(c).toBe('manual');
  });

  it('has no chip for a plain bank spend row', () => {
    // Arrange
    const x = item();
    // Act
    const c = chipOf(x, true);
    // Assert
    expect(c).toBeNull();
  });
});

describe('day groups', () => {
  it('groups rows of one day and sums their spending', () => {
    // Arrange
    const rows = [item({ id: 'a' }), item({ id: 'b', spend_amount: 50 }), item({ id: 'c', occurred_at: '2026-01-03T10:00:00Z' })];
    // Act
    const groups = groupByDay(rows, 'en');
    // Assert
    expect(groups.map((g) => [g.items.length, g.spend])).toEqual([[2, 150], [1, 100]]);
  });
});
