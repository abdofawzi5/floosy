import { checkRule, matches, otherMatches, reviewRows } from './reviewCalc';

const item = (merchant_id: string | null, last_seen: string | null) => ({ merchant_id, last_seen, example_sms: null, total_egp: 5, tx_count: 1 });

describe('reviewRows', () => {
  test('drops merchants last seen before 2025', () => {
    // Arrange
    const items = [item('OLD 1', '2024-12-31T10:00:00Z'), item('NEW 2', '2025-01-01T10:00:00Z')];
    // Act
    const ids = reviewRows(items).map((r) => r.merchant_id);
    // Assert
    expect(ids).toEqual(['NEW 2']);
  });

  test('keeps a merchant with no date and drops one with no id', () => {
    // Arrange
    const items = [item('NODATE', null), item(null, '2026-01-01T00:00:00Z')];
    // Act
    const ids = reviewRows(items).map((r) => r.merchant_id);
    // Assert
    expect(ids).toEqual(['NODATE']);
  });
});

describe('matches', () => {
  test('plain text is a case-insensitive contains', () => {
    // Arrange / Act / Assert
    expect(matches('shop', 'SAMPLE SHOP 1')).toBe(true);
  });

  test('a bad regex gives null', () => {
    // Arrange / Act / Assert
    expect(matches('re:(', 'SAMPLE')).toBeNull();
  });
});

describe('checkRule', () => {
  test('empty text is refused', () => {
    // Arrange / Act / Assert
    expect(checkRule('SAMPLE', '  ').issue).toBe('empty');
  });

  test('a pattern that misses this merchant is refused', () => {
    // Arrange / Act / Assert
    expect(checkRule('SAMPLE', 'other').issue).toBe('nomatch');
  });

  test('a good pattern is trimmed and accepted', () => {
    // Arrange / Act / Assert
    expect(checkRule('SAMPLE SHOP 1', ' shop ')).toEqual({ pattern: 'shop', issue: null });
  });
});

describe('otherMatches', () => {
  test('lists other inbox merchants the pattern catches, not the skipped ones', () => {
    // Arrange
    const ids = ['SAMPLE SHOP 1', 'SAMPLE SHOP 2', 'DEMO CAFE'];
    // Act
    const hit = otherMatches('shop', ids, ['SAMPLE SHOP 1']);
    // Assert
    expect(hit).toEqual(['SAMPLE SHOP 2']);
  });
});

describe('checkRule: syntax the database cannot read', () => {
  test.each([
    ['lookbehind', 're:(?<=shop)\\d'],
    ['negative lookbehind', 're:(?<!shop)\\d'],
    ['named group', 're:(?<name>shop)'],
    ['named backreference', 're:(shop)\\k<name>'],
    ['unicode property', 're:\\p{L}+'],
    ['slash flags', 're:/shop/u'],
  ])('rejects %s', (_label, pattern) => {
    // Arrange / Act
    const { issue } = checkRule('SAMPLE SHOP 1', pattern);
    // Assert
    expect(issue).toBe('unsupported');
  });

  test('a plain regex with a lookahead is still accepted', () => {
    // Arrange / Act
    const { issue } = checkRule('SAMPLE SHOP 1', 're:shop(?= 1)');
    // Assert
    expect(issue).toBeNull();
  });

  test('an unsupported pattern matches no other merchant', () => {
    // Arrange / Act
    const others = otherMatches('re:(?<=SAMPLE )SHOP', ['SAMPLE SHOP 2'], []);
    // Assert
    expect(others).toEqual([]);
  });
});
