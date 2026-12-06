import { describe, expect, it } from 'vitest';
import { CURRENCY_INVALIDATES, FLAG_INVALIDATES, RATE_INVALIDATES } from './useSettingsMutations';

describe('settings mutation keys', () => {
  it('a currency change refreshes only ref.settings', () => {
    // Arrange
    const expected = [['ref', 'settings']];
    // Act
    const keys = CURRENCY_INVALIDATES;
    // Assert
    expect(keys).toEqual(expected);
  });

  it('a flag change refreshes only ref.settings', () => {
    // Arrange
    const expected = [['ref', 'settings']];
    // Act
    const keys = FLAG_INVALIDATES;
    // Assert
    expect(keys).toEqual(expected);
  });

  it('a rate edit refreshes the rates, their sources and the USD months', () => {
    // Arrange
    const expected = [['ref', 'rates'], ['settings', 'fxRates'], ['usd'], ['overview']];
    // Act
    const keys = RATE_INVALIDATES;
    // Assert
    expect(keys).toEqual(expected);
  });
});
