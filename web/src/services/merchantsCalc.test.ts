import type { Merchant, SubscriptionLink } from '../types/domain';
import { asSort, droppedLinks, listMerchants, pluralForm, validateEdit, type MerchantSort } from './merchantsCalc';

const merchant = (id: string, display_name: string | null, tx_count: number, spent_egp: number, last_seen: string | null): Merchant =>
  ({ id, display_name, tx_count, spent_egp, last_seen, app_domain: null, category_id: null, category_source: null, logo_data: null, not_subscription: false });
const R = [
  merchant('AAA 1', 'Zed Cafe', 2, 50, '2026-11-01'),
  merchant('BBB 2', null, 9, 10, '2026-11-20'),
  merchant('EMPTY', null, 0, 0, null),
  merchant('CCC 3', 'Alpha', 1, 99, '2026-10-05'),
];
const ids = (rows: Merchant[], o: { q?: string; sort?: MerchantSort }) => listMerchants(rows, o).map(m => m.id);

describe('listMerchants', () => {
  test.each([
    ['spend', ['CCC 3', 'AAA 1', 'BBB 2', 'EMPTY']],
    ['count', ['BBB 2', 'AAA 1', 'CCC 3', 'EMPTY']],
    ['seen', ['BBB 2', 'AAA 1', 'CCC 3', 'EMPTY']],
    ['name', ['CCC 3', 'BBB 2', 'AAA 1', 'EMPTY']],
  ] as const)('sort by %s keeps empty merchants last', (sort, expected) => {
    // Arrange
    const opts = { sort };
    // Act
    const out = ids(R, opts);
    // Assert
    expect(out).toEqual(expected);
  });

  test.each([
    ['zed', ['AAA 1']],
    ['aaa', ['AAA 1']],
    ['nope', []],
  ])('search %j matches name or bank name', (q, expected) => {
    // Arrange
    const opts = { q };
    // Act
    const out = ids(R, opts);
    // Assert
    expect(out).toEqual(expected);
  });

  const A = [merchant('ARB 1', 'متجر ألف', 1, 5, '2026-11-01'), merchant('ARB 2', 'متجر باء', 1, 4, '2026-11-01')];

  test.each([
    ['plain alef', 'متجر الف', ['ARB 1']],
    ['hamza-below alef', 'متجر إلف', ['ARB 1']],
    ['bank name', 'arb 2', ['ARB 2']],
  ])('Arabic search folds forms: %s', (_label, q, expected) => {
    // Arrange
    const opts = { q };
    // Act
    const out = ids(A, opts);
    // Assert
    expect(out).toEqual(expected);
  });

  const T = ['Cc', 'Aa', 'Bb'].map(n => merchant(n.toUpperCase(), n, 2, 10, '2026-11-01'));

  test.each(['spend', 'count', 'seen', 'name'] as const)('ties on %s fall back to name A-Z', sort => {
    // Arrange
    const opts = { sort };
    // Act
    const names = listMerchants(T, opts).map(m => m.display_name);
    // Assert
    expect(names).toEqual(['Aa', 'Bb', 'Cc']);
  });

  test.each(['spend', 'count', 'seen', 'name'] as const)('order is stable for reversed input, sort %s', sort => {
    // Arrange
    const reversed = [...T].reverse();
    // Act
    const names = listMerchants(reversed, { sort }).map(m => m.display_name);
    // Assert
    expect(names).toEqual(['Aa', 'Bb', 'Cc']);
  });
});

describe('droppedLinks', () => {
  const L = (merchant_id: string, amount: number, currency = 'EGP'): Pick<SubscriptionLink, 'merchant_id' | 'amount' | 'currency'> => ({ merchant_id, amount, currency });

  test('a kept link wins over the same price on merged merchants', () => {
    // Arrange
    const links = [L('K', 10), L('A', 10), L('B', 10)];
    // Act
    const n = droppedLinks(links, 'K', ['A', 'B']);
    // Assert
    expect(n).toBe(2);
  });

  test('without a kept link one per group survives', () => {
    // Arrange
    const links = [L('A', 10), L('B', 10), L('B', 5)];
    // Act
    const n = droppedLinks(links, 'K', ['A', 'B']);
    // Assert
    expect(n).toBe(1);
  });

  test('different currencies or merchants outside the merge drop nothing', () => {
    // Arrange
    const links = [L('A', 10), L('B', 10, 'USD'), L('Z', 10)];
    // Act
    const n = droppedLinks(links, 'K', ['A', 'B']);
    // Assert
    expect(n).toBe(0);
  });
});

describe('validateEdit', () => {
  test('an empty name means use the bank name', () => {
    // Arrange / Act
    const r = validateEdit('  ', '', false);
    // Assert
    expect(r).toEqual({ patch: { display_name: null } });
  });

  test('a name over 80 characters is rejected', () => {
    // Arrange / Act
    const r = validateEdit('x'.repeat(81), '', false);
    // Assert
    expect(r).toEqual({ errors: { name: 'bad_name' } });
  });

  test('a domain is lower-cased and kept', () => {
    // Arrange / Act
    const r = validateEdit('Shop', ' Example.COM ', true);
    // Assert
    expect(r).toEqual({ patch: { display_name: 'Shop', app_domain: 'example.com' } });
  });

  test('a domain with a path is rejected', () => {
    // Arrange / Act
    const r = validateEdit('', 'example.com/x', true);
    // Assert
    expect(r).toEqual({ errors: { domain: 'bad_dom' } });
  });
});

describe('pluralForm', () => {
  test('Arabic 2 is the dual form', () => {
    // Arrange / Act / Assert
    expect(pluralForm('ar', 2)).toBe('two');
  });

  test('Arabic 0 reads as other', () => {
    // Arrange / Act / Assert
    expect(pluralForm('ar', 0)).toBe('other');
  });
});

describe('asSort', () => {
  test('an unknown sort gives the default', () => {
    // Arrange / Act / Assert
    expect(asSort('nope')).toBe('spend');
  });
});
