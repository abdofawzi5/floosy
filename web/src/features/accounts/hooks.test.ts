import { describe, expect, it } from 'vitest';
import { queryKeys } from '../../services/queryKeys';
import { SAVE_ACCOUNT_KEYS } from './hooks';

describe('SAVE_ACCOUNT_KEYS', () => {
  it('lists only the accounts keys and the account reference', () => {
    // Arrange / Act
    const keys = SAVE_ACCOUNT_KEYS;
    // Assert
    expect(keys).toEqual([queryKeys.accounts.all, queryKeys.ref.accounts()]);
  });
});
