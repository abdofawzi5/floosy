import { describe, expect, it } from 'vitest';
import {
  accountName, categoryOptions, defaultCurrency, flagsAvailable, merchantName, monthRate, name, palVar, pickable, rowLabel, userCategories,
} from './referenceHelpers';
import type { Category, Rate } from '../types/domain';

const cat = (o: Partial<Category> & { id: string }): Category => ({ name: o.id, name_ar: null, type: 'expense', disabled: false, icon: null, color: null, color_hex: null, ...o }) as Category;

describe('name', () => {
  it('uses the Arabic name in Arabic', () => {
    // Arrange
    const item = { name: 'Food', name_ar: 'طعام' };
    // Act
    const label = name(item, 'ar');
    // Assert
    expect(label).toBe('طعام');
  });

  it('falls back to the English name when the Arabic one is missing', () => {
    // Arrange
    const item = { name: 'Food', name_ar: null };
    // Act
    const label = name(item, 'ar');
    // Assert
    expect(label).toBe('Food');
  });

  it('marks a disabled item when asked', () => {
    // Arrange
    const item = { name: 'Food', disabled: true };
    // Act
    const label = name(item, 'en', true);
    // Assert
    expect(label).toBe('Food (disabled)');
  });

  it('does not mark a disabled item by default', () => {
    // Arrange
    const item = { name: 'Food', disabled: true };
    // Act
    const label = name(item, 'en');
    // Assert
    expect(label).toBe('Food');
  });
});

describe('pickable', () => {
  it('drops disabled items when none is selected', () => {
    // Arrange
    const list = [{ id: 'a', disabled: true }, { id: 'b' }];
    // Act
    const ids = pickable(list).map((i) => i.id);
    // Assert
    expect(ids).toEqual(['b']);
  });

  it('ignores a keepId that is missing from the list', () => {
    // Arrange
    const list = [{ id: 'a', disabled: true }];
    // Act
    const ids = pickable(list, 'zzz');
    // Assert
    expect(ids).toEqual([]);
  });
});

describe('userCategories', () => {
  it('keeps expense and installment, drops uncategorised and other types', () => {
    // Arrange
    const list = [cat({ id: 'a' }), cat({ id: 'b', type: 'installment' }), cat({ id: 'uncategorised' }), cat({ id: 'c', type: 'income' })];
    // Act
    const ids = userCategories(list).map((c) => c.id);
    // Assert
    expect(ids).toEqual(['a', 'b']);
  });
});

describe('categoryOptions', () => {
  it('falls back to the English name for the Arabic label', () => {
    // Arrange
    const list = [cat({ id: 'a', name: 'Food', name_ar: null })];
    // Act
    const options = categoryOptions(list);
    // Assert
    expect(options[0]?.labelAr).toBe('Food');
  });

  it('keeps a disabled category that is selected', () => {
    // Arrange
    const list = [cat({ id: 'a', disabled: true })];
    // Act
    const options = categoryOptions(list, 'a');
    // Assert
    expect(options.map((o) => o.value)).toEqual(['a']);
  });

  it('lists income categories when all is set', () => {
    // Arrange
    const list = [cat({ id: 'a' }), cat({ id: 'c', type: 'income' })];
    // Act
    const options = categoryOptions(list, null, true);
    // Assert
    expect(options.map((o) => o.value)).toEqual(['a', 'c']);
  });
});

describe('merchantName', () => {
  it('returns the display name', () => {
    // Arrange
    const merchants = [{ id: 'm1', display_name: ' Cafe ', category_id: 'c1' }];
    // Act
    const label = merchantName(merchants, 'm1');
    // Assert
    expect(label).toBe('Cafe');
  });

  it('returns empty text for a missing id', () => {
    // Arrange
    const merchants = [{ id: 'm1', display_name: 'Cafe', category_id: 'c1' }];
    // Act
    const label = merchantName(merchants, null);
    // Assert
    expect(label).toBe('');
  });

  it('falls back to the id for an unknown merchant', () => {
    // Arrange
    const merchants: { id: string; display_name: string; category_id: string }[] = [];
    // Act
    const label = merchantName(merchants, 'm9');
    // Assert
    expect(label).toBe('m9');
  });
});

describe('accountName', () => {
  it('uses the account label', () => {
    // Arrange
    const accounts = [{ id: 'a1', label: 'Main' }];
    // Act
    const label = accountName('a1', accounts, 'en');
    // Assert
    expect(label).toBe('Main');
  });

  it('names the cash account Cash in English', () => {
    // Arrange
    const accounts: { id: string }[] = [];
    // Act
    const label = accountName('cash', accounts, 'en');
    // Assert
    expect(label).toBe('Cash');
  });

  it('falls back to the id for an unlabelled account', () => {
    // Arrange
    const accounts = [{ id: 'a1', label: null }];
    // Act
    const label = accountName({ id: 'a1', label: null }, accounts, 'en');
    // Assert
    expect(label).toBe('a1');
  });

  it('returns empty text for a missing account', () => {
    // Arrange
    const accounts: { id: string }[] = [];
    // Act
    const label = accountName(null, accounts, 'en');
    // Assert
    expect(label).toBe('');
  });
});

describe('rowLabel', () => {
  it('prefers the row description', () => {
    // Arrange
    const row = { description: ' Lunch ', merchant_id: 'm1' };
    // Act
    const label = rowLabel(row, [{ id: 'm1', display_name: 'Cafe', category_id: 'c1' }]);
    // Assert
    expect(label).toBe('Lunch');
  });

  it('uses the merchant name when there is no description', () => {
    // Arrange
    const row = { description: '  ', merchant_id: 'm1' };
    // Act
    const label = rowLabel(row, [{ id: 'm1', display_name: 'Cafe', category_id: 'c1' }]);
    // Assert
    expect(label).toBe('Cafe');
  });

  it('returns empty text when there is neither', () => {
    // Arrange
    const row = {};
    // Act
    const label = rowLabel(row, []);
    // Assert
    expect(label).toBe('');
  });
});

describe('defaultCurrency', () => {
  it('uses the settings currency', () => {
    // Arrange
    const settings = { default_currency: 'USD' };
    // Act
    const currency = defaultCurrency(settings);
    // Assert
    expect(currency).toBe('USD');
  });

  it('defaults to EGP without settings', () => {
    // Arrange
    const settings = null;
    // Act
    const currency = defaultCurrency(settings);
    // Assert
    expect(currency).toBe('EGP');
  });
});

describe('monthRate', () => {
  it('finds the rate of a month', () => {
    // Arrange
    const row = (month: string): Rate => ({ month, egp_per_usd: 50, estimated: false, rate_month: month });
    const rates = [row('2026-01'), row('2026-02')];
    // Act
    const rate = monthRate(rates, '2026-02');
    // Assert
    expect(rate).toBe(rates[1]);
  });

  it('returns undefined for a month with no rate', () => {
    // Arrange
    const rates: Rate[] = [];
    // Act
    const rate = monthRate(rates, '2026-02');
    // Assert
    expect(rate).toBeUndefined();
  });
});

describe('flagsAvailable', () => {
  it('is false without a settings row', () => {
    // Arrange
    const settings = null;
    // Act
    const available = flagsAvailable(settings);
    // Assert
    expect(available).toBe(false);
  });

  it('is true once the settings row exists', () => {
    // Arrange
    const settings = { default_currency: 'EGP' };
    // Act
    const available = flagsAvailable(settings);
    // Assert
    expect(available).toBe(true);
  });
});

describe('palVar', () => {
  it('returns the grey token without an index', () => {
    // Arrange
    const index = null;
    // Act
    const token = palVar(index);
    // Assert
    expect(token).toBe('var(--gray)');
  });

  it('lets a custom hex win', () => {
    // Arrange
    const hex = '#112233';
    // Act
    const token = palVar(2, hex);
    // Assert
    expect(token).toBe('#112233');
  });
});
