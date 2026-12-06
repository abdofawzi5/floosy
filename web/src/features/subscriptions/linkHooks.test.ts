import { describe, expect, it } from 'vitest';
import { queryKeys } from '../../services/queryKeys';
import { LINK_KEYS } from './linkHooks';

describe('LINK_KEYS', () => {
  it('lists exactly the subscriptions, linked-charges, transactions and review keys', () => {
    // Arrange
    const expected = [queryKeys.subscriptions.all, queryKeys.ref.linkedCharges(), queryKeys.transactions.all, queryKeys.review.all];

    // Act
    const keys = [...LINK_KEYS];

    // Assert
    expect(keys).toEqual(expected);
  });
});
