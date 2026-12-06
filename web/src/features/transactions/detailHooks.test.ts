import { describe, expect, it } from 'vitest';
import { queryKeys } from '../../services/queryKeys';
import { MONEY_KEYS, TAG_KEYS, WORTH_KEYS } from './detailHooks';

describe('transaction detail invalidation lists', () => {
  it('a save or delete refreshes lists, totals, report, review, subscriptions, accounts and merchants', () => {
    // Arrange
    const expected = [
      queryKeys.transactions.all, queryKeys.overview.all, queryKeys.report.all, queryKeys.review.all,
      queryKeys.subscriptions.all, queryKeys.ref.linkedCharges(), queryKeys.accounts.all, queryKeys.merchants.all,
    ];
    // Act
    const keys = [...MONEY_KEYS];
    // Assert
    expect(keys).toEqual(expected);
  });

  it('a tag change refreshes lists, overview and report only', () => {
    // Arrange
    const expected = [queryKeys.transactions.all, queryKeys.overview.all, queryKeys.report.all];
    // Act
    const keys = [...TAG_KEYS];
    // Assert
    expect(keys).toEqual(expected);
  });

  it('a rating refreshes lists and regret cards only', () => {
    // Arrange
    const expected = [queryKeys.transactions.all, queryKeys.overview.regret(), queryKeys.checkin.all];
    // Act
    const keys = [...WORTH_KEYS];
    // Assert
    expect(keys).toEqual(expected);
  });
});
