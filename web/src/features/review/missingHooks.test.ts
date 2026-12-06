import { PATCH_KEYS, RATE_KEYS, RELINK_KEYS } from './missingHooks';

const names = (keys: readonly (readonly unknown[])[]) => keys.map((k) => k.join('/'));

test('a link field change refreshes the cards, badge and subscriptions only', () => {
  // Arrange / Act / Assert
  expect(names(PATCH_KEYS)).toEqual(['review/missing', 'review/suggestions', 'review/badge', 'subscriptions']);
});

test('a dollar rate refreshes the cards, rates, dollar totals, overview and transactions only', () => {
  // Arrange / Act / Assert
  expect(names(RATE_KEYS)).toEqual(['review/missing', 'review/badge', 'ref/rates', 'settings/fxRates', 'usd', 'overview', 'transactions']);
});

test('relinking charges refreshes the suggestions, matches and charge lists only', () => {
  // Arrange / Act / Assert
  expect(names(RELINK_KEYS)).toEqual(['review/suggestions', 'review/missing', 'review/badge', 'subscriptions', 'ref/linkedCharges', 'transactions']);
});
