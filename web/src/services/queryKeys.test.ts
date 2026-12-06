import { describe, expect, it } from 'vitest';
import { queryKeys } from './queryKeys';

describe('queryKeys', () => {
  it('gives different overview keys for two different months', () => {
    // Arrange
    const a = '2026-01';
    const b = '2026-02';
    // Act
    const [keyA, keyB] = [queryKeys.overview.kpis(a), queryKeys.overview.kpis(b)];
    // Assert
    expect(keyA).not.toEqual(keyB);
  });

  it('gives equal keys for the same month', () => {
    // Arrange
    const month = '2026-01';
    // Act
    const [first, second] = [queryKeys.overview.spending(month), queryKeys.overview.spending(month)];
    // Assert
    expect(first).toEqual(second);
  });

  it('gives equal keys for equal filter objects', () => {
    // Arrange
    const make = () => ({ category: 'c1', tags: ['a', 'b'], hidden: false });
    // Act
    const [first, second] = [queryKeys.transactions.list(make()), queryKeys.transactions.list(make())];
    // Assert
    expect(first).toEqual(second);
  });

  it('gives different keys for different filters', () => {
    // Arrange
    const a = { category: 'c1' };
    const b = { category: 'c2' };
    // Act
    const [keyA, keyB] = [queryKeys.transactions.list(a), queryKeys.transactions.list(b)];
    // Assert
    expect(keyA).not.toEqual(keyB);
  });

  it('starts every key of a group with the group prefix so one invalidation covers it', () => {
    // Arrange
    const prefix = queryKeys.ref.all;
    // Act
    const keys = [queryKeys.ref.categories(), queryKeys.ref.merchants(), queryKeys.ref.settings(), queryKeys.ref.rates()];
    // Assert
    expect(keys.every((k) => k[0] === prefix[0])).toBe(true);
  });

  it('separates two ids in the same card', () => {
    // Arrange
    const [a, b] = ['t1', 't2'];
    // Act
    const [keyA, keyB] = [queryKeys.transactions.detail(a), queryKeys.transactions.detail(b)];
    // Assert
    expect(keyA).not.toEqual(keyB);
  });

  it('keeps the all-categories settings key apart from one category', () => {
    // Arrange
    const category = 'c1';
    // Act
    const [all, one] = [queryKeys.settings.categoryTags(), queryKeys.settings.categoryTags(category)];
    // Assert
    expect(all).not.toEqual(one);
  });

  it('uses no key twice across groups', () => {
    // Arrange
    const keys = Object.values(queryKeys).flatMap((group) =>
      Object.values(group).filter((v): v is () => readonly unknown[] => typeof v === 'function' && v.length === 0).map((f) => JSON.stringify(f())),
    );
    // Act
    const unique = new Set(keys);
    // Assert
    expect(unique.size).toBe(keys.length);
  });
});
