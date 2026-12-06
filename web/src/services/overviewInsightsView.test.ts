import { expect, test } from 'vitest';
import { cashView, heatView, leftTodayView } from './overviewInsightsView';
import type { Category } from '../types/domain';

const cat = (id: string, budget: number | null): Category => ({ id, name: id, name_ar: null, type: 'expense', icon: 'tag', color: 1, color_hex: null, monthly_budget_egp: budget, disabled: false });

test('left today spreads the remaining budget over the days left', () => {
  // Arrange
  const rows = [{ category_id: 'a', spend_amount: 300, occurred_at: '2026-02-03T10:00:00Z' }];
  // Act
  const v = leftTodayView([cat('a', 1000)], rows, '2026-02-20');
  // Assert
  expect(v).toMatchObject({ state: 'ok', perDay: 700 / 9 });
});

test('heat view marks days after today as future', () => {
  // Arrange
  const rows = [{ occurred_at: '2026-02-03T10:00:00Z', spend_amount: 50 }];
  // Act
  const v = heatView(rows, '2026-02', '2026-02-10', 1);
  // Assert
  expect(v.cells.filter((c) => c.future)).toHaveLength(18);
});

test('heat view counts the no-spend streak up to today', () => {
  // Arrange
  const rows = [{ occurred_at: '2026-02-03T10:00:00Z', spend_amount: 50 }];
  // Act
  const v = heatView(rows, '2026-02', '2026-02-10', 1);
  // Assert
  expect(v.now).toBe(7);
});

test('cash view reports the ATM money not logged yet', () => {
  // Arrange
  const rows = [
    { id: 'w1', kind: 'atm', occurred_at: '2026-02-05T10:00:00Z', amount_egp: 1000 },
    { id: 'e1', kind: 'cash_expense', occurred_at: '2026-02-06T10:00:00Z', amount_egp: 400 },
  ];
  // Act
  const v = cashView(rows, '2026-02-10');
  // Assert
  expect(v.check.left).toBe(600);
});

test('cash view counts expenses waiting for a rate', () => {
  // Arrange
  const rows = [{ id: 'e1', kind: 'cash_expense', occurred_at: '2026-02-06T10:00:00Z', amount_egp: null }];
  // Act
  const v = cashView(rows, '2026-02-10');
  // Assert
  expect(v.pending).toBe(1);
});
