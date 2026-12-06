import { CATEGORY_KEYS, MERGE_KEYS, NOT_SUB_KEYS, RENAME_KEYS } from './hooks';

const roots = (keys: readonly (readonly unknown[])[]) => keys.map((k) => k.join('/'));

describe('merchant mutation keys', () => {
  test('a category change refreshes merchants, reference, transactions, subscriptions, overview and review only', () => {
    // Arrange / Act / Assert
    expect(roots(CATEGORY_KEYS)).toEqual(['merchants', 'ref/merchants', 'transactions', 'subscriptions', 'overview', 'review']);
  });

  test('a rename refreshes merchants, reference, transactions, subscriptions and review only', () => {
    // Arrange / Act / Assert
    expect(roots(RENAME_KEYS)).toEqual(['merchants', 'ref/merchants', 'transactions', 'subscriptions', 'review']);
  });

  test('a merge refreshes the rename keys plus overview', () => {
    // Arrange / Act / Assert
    expect(roots(MERGE_KEYS)).toEqual([...roots(RENAME_KEYS), 'overview']);
  });

  test('"not a subscription" refreshes merchants, subscriptions and the review missing cards only', () => {
    // Arrange / Act / Assert
    expect(roots(NOT_SUB_KEYS)).toEqual(['merchants', 'subscriptions', 'review/missing']);
  });
});
