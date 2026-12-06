import { describe, expect, it } from 'vitest';
import { queryKeys } from '../../services/queryKeys';
import { FORM_KEYS } from './formHooks';

describe('transaction form invalidation list', () => {
  it('an add, edit or hide refreshes lists, overview (KPIs), report, review, subscriptions, accounts (cash check) and merchants', () => {
    // Arrange
    const expected = [
      queryKeys.transactions.all, queryKeys.overview.all, queryKeys.report.all, queryKeys.review.all,
      queryKeys.subscriptions.all, queryKeys.ref.linkedCharges(), queryKeys.accounts.all, queryKeys.merchants.all,
    ];
    // Act
    const keys = [...FORM_KEYS];
    // Assert
    expect(keys).toEqual(expected);
  });
  it('the cash check key sits under the accounts group that is refreshed', () => {
    // Arrange
    const group = queryKeys.accounts.all;
    // Act
    const check = queryKeys.accounts.cashCheck('2026-11');
    // Assert
    expect(check.slice(0, 1)).toEqual(group);
  });
});
