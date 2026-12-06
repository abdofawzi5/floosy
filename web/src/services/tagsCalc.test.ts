import { describe, expect, it } from 'vitest';
import { checkNames, tagUsage } from './tagsCalc';

describe('tagUsage', () => {
  it('counts transactions and accounts, and each active category once', () => {
    // Arrange
    const links = {
      categoryLinks: [{ category_id: 'a', tag_id: 't', until: null }, { category_id: 'a', tag_id: 't', until: '2999-01-01' }, { category_id: 'b', tag_id: 't', until: '2020-01-01' }],
      txTags: [{ tag_id: 't' }, { tag_id: 't' }],
      accTags: [{ tag_id: 't' }],
    };
    // Act
    const usage = tagUsage(links, '2026-01-01').get('t');
    // Assert
    expect(usage).toEqual({ tx: 2, cat: 1, acc: 1 });
  });
});

describe('checkNames', () => {
  it('rejects an empty and a 41-character name', () => {
    // Arrange
    const long = 'x'.repeat(41);
    // Act
    const check = checkNames('  ', long);
    // Assert
    expect(check).toEqual({ en: false, ar: false });
  });
});
