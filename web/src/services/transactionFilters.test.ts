import { describe, expect, it } from 'vitest';
import { activeKeys, allMonths, blankFilters, dialogCount, filtersFromParams, hashFromFilters, monthList, pluralKey } from './transactionFilters';

const CUR = '2026-12';

describe('transaction filters in the hash', () => {
  it('reads every param', () => {
    // Arrange
    const params = { month: '2026-10', show: 'cash', category: 'food', account: 'a1', tag: 't1', merchant: 'm1', q: 'tea' };
    // Act
    const f = filtersFromParams(params, CUR);
    // Assert
    expect(f).toEqual({ month: '2026-10', show: 'cash', cat: 'food', acct: 'a1', tag: 't1', merchant: 'm1', q: 'tea' });
  });

  it('ignores an unknown show value and a bad month', () => {
    // Arrange
    const params = { month: 'oct', show: 'bogus' };
    // Act
    const f = filtersFromParams(params, CUR);
    // Assert
    expect(f).toEqual(blankFilters(CUR));
  });

  it('cuts the search text at 100 characters', () => {
    // Arrange
    const params = { q: 'x'.repeat(150) };
    // Act
    const f = filtersFromParams(params, CUR);
    // Assert
    expect(f.q).toHaveLength(100);
  });

  it('writes no params for the default filters', () => {
    // Arrange
    const f = blankFilters(CUR);
    // Act
    const hash = hashFromFilters(f, CUR);
    // Assert
    expect(hash).toBe('#transactions');
  });

  it('round-trips a filter set through the hash', () => {
    // Arrange
    const f = { ...blankFilters('2026-10'), show: 'usd' as const, cat: 'food', q: 'tea' };
    // Act
    const back = filtersFromParams(Object.fromEntries(new URLSearchParams(hashFromFilters(f, CUR).split('?')[1])), CUR);
    // Assert
    expect(back).toEqual(f);
  });
});

describe('transaction filter rules', () => {
  it('spans all months for a merchant filter', () => {
    // Arrange
    const f = { ...blankFilters(CUR), merchant: 'm1' };
    // Act
    const all = allMonths(f);
    // Assert
    expect(all).toBe(true);
  });

  it('lists only Show for the Hidden list', () => {
    // Arrange
    const f = { ...blankFilters(CUR), show: 'hidden' as const, cat: 'food', q: 'tea' };
    // Act
    const keys = activeKeys(f);
    // Assert
    expect(keys).toEqual(['show']);
  });

  it('counts dialog filters without the search text', () => {
    // Arrange
    const f = { ...blankFilters(CUR), cat: 'food', q: 'tea' };
    // Act
    const n = dialogCount(f);
    // Assert
    expect(n).toBe(1);
  });

  it('adds a selected month outside the 24-month window', () => {
    // Arrange
    const prev = (m: string) => { const [y = 0, mo = 1] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 2, 1)); return d.toISOString().slice(0, 7); };
    // Act
    const months = monthList(CUR, '2020-01', prev);
    // Assert
    expect(months[0]).toBe('2020-01');
  });

  it('reads Arabic zero as other', () => {
    // Arrange / Act
    const key = pluralKey(0, 'ar');
    // Assert
    expect(key).toBe('other');
  });
});
