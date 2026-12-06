import { ASSIGN_KEYS } from './hooks';

describe('review mutation keys', () => {
  test('an assignment refreshes the list, badge, merchants, transactions and overview only', () => {
    // Arrange
    const roots = ASSIGN_KEYS.map((k) => k.join('/'));
    // Act / Assert
    expect(roots).toEqual(['review/items', 'review/badge', 'ref/merchants', 'merchants', 'transactions', 'overview']);
  });
});
