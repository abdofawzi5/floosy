import type { Category } from '../types/domain';
import { keyOf, suggest, type KnownMerchant } from './reviewSuggestCalc';

type Cat = Pick<Category, 'id' | 'disabled'>;
const cats: Cat[] = ['groceries', 'subs', 'transport', 'car', 'old', 'uncategorised'].map(id => ({ id, disabled: id === 'old' }));
const m = (id: string, category_id: string): KnownMerchant => ({ id, category_id });

describe('keyOf', () => {
  test.each([
    ['FRESHMART 0231', 'FRESHMART'],
    ['PAYPAL *STREAMLY', 'STREAMLY'],
    ['MARKET 24', ''],
    ['www.streamly.com', 'STREAMLY'],
    ['متجر النور 12', 'متجر'],
    ['SQ *BEANHOUSE', 'BEANHOUSE'],
    ['SP * Beanhouse 2', 'BEANHOUSE'],
    ['GOOGLE *CLOUDCO', 'CLOUDCO'],
    ['PAYPAL *متجر النور', 'متجر'],
    ['', ''],
    ['12 34 !!', ''],
  ])('%j gives %j', (id, expected) => {
    // Arrange
    const input = id;
    // Act
    const key = keyOf(input);
    // Assert
    expect(key).toBe(expected);
  });
});

describe('suggest', () => {
  test('branches of one merchant: the first by name is "like"', () => {
    // Arrange
    const known = [m('FRESHMART 0877', 'groceries'), m('FRESHMART 0112', 'groceries')];
    // Act
    const r = suggest(['FRESHMART 0231'], known, cats);
    // Assert
    expect(r.get('FRESHMART 0231')).toEqual({ category_id: 'groceries', likeId: 'FRESHMART 0112' });
  });

  test('a processor prefix is ignored', () => {
    // Arrange
    const known = [m('STREAMLY.COM', 'subs')];
    // Act
    const r = suggest(['PAYPAL *STREAMLY'], known, cats);
    // Assert
    expect(r.get('PAYPAL *STREAMLY')).toEqual({ category_id: 'subs', likeId: 'STREAMLY.COM' });
  });

  test('disagreeing categories give none', () => {
    // Arrange
    const known = [m('QUICKFUEL 3', 'transport'), m('QUICKFUEL 9', 'car')];
    // Act
    const r = suggest(['QUICKFUEL 12'], known, cats);
    // Assert
    expect(r.size).toBe(0);
  });

  test('a generic word gives none', () => {
    // Arrange
    const known = [m('MARKET 5', 'groceries')];
    // Act
    const r = suggest(['MARKET 24'], known, cats);
    // Assert
    expect(r.size).toBe(0);
  });

  test('a disabled category gives none', () => {
    // Arrange
    const known = [m('OLDSHOP 2', 'old')];
    // Act
    const r = suggest(['OLDSHOP 1'], known, cats);
    // Assert
    expect(r.size).toBe(0);
  });

  test('uncategorised gives none', () => {
    // Arrange
    const known = [m('NEWCO 2', 'uncategorised')];
    // Act
    const r = suggest(['NEWCO 1'], known, cats);
    // Assert
    expect(r.size).toBe(0);
  });

  test('80% rule: 4 of 5 agreeing suggests', () => {
    // Arrange
    const five = ['a', 'b', 'c', 'd'].map(x => m(`ZEDMART ${x}`, 'groceries')).concat(m('ZEDMART e', 'car'));
    // Act
    const r = suggest(['ZEDMART 1'], five, cats);
    // Assert
    expect(r.get('ZEDMART 1')?.category_id).toBe('groceries');
  });

  test('80% rule: 3 of 4 agreeing does not', () => {
    // Arrange
    const four = ['b', 'c', 'd'].map(x => m(`ZEDMART ${x}`, 'groceries')).concat(m('ZEDMART e', 'car'));
    // Act
    const r = suggest(['ZEDMART 1'], four, cats);
    // Assert
    expect(r.size).toBe(0);
  });

  test('Arabic letters match', () => {
    // Arrange
    const known = [m('متجر النور 3', 'groceries')];
    // Act
    const r = suggest(['متجر النور 7'], known, cats);
    // Assert
    expect(r.get('متجر النور 7')?.category_id).toBe('groceries');
  });

  test('Arabic ids with a prefix match', () => {
    // Arrange
    const known = [m('متجر النور 3', 'groceries')];
    // Act
    const r = suggest(['PAYPAL *متجر النور'], known, cats);
    // Assert
    expect(r.get('PAYPAL *متجر النور')?.likeId).toBe('متجر النور 3');
  });

  test('no inbox ids gives none', () => {
    // Arrange
    const known = [m('A B', 'groceries')];
    // Act
    const r = suggest([], known, cats);
    // Assert
    expect(r.size).toBe(0);
  });

  test('no known merchants gives none', () => {
    // Arrange
    const known: KnownMerchant[] = [];
    // Act
    const r = suggest(['FRESHMART 1'], known, cats);
    // Assert
    expect(r.size).toBe(0);
  });

  test('the proposal examples give exactly two suggestions in inbox order', () => {
    // Arrange
    const known = [m('FRESHMART 0112', 'groceries'), m('FRESHMART 0877', 'groceries'), m('STREAMLY.COM', 'subs'), m('QUICKFUEL 3', 'transport'), m('QUICKFUEL 9', 'car'), m('MARKET 5', 'groceries')];
    // Act
    const r = suggest(['FRESHMART 0231', 'PAYPAL *STREAMLY', 'QUICKFUEL 12', 'MARKET 24'], known, cats);
    // Assert
    expect([...r]).toEqual([['FRESHMART 0231', { category_id: 'groceries', likeId: 'FRESHMART 0112' }], ['PAYPAL *STREAMLY', { category_id: 'subs', likeId: 'STREAMLY.COM' }]]);
  });

  test('a disabled category among known merchants is ignored, the rest still count', () => {
    // Arrange
    const known = [m('NEWCO 2', 'old'), m('NEWCO 3', 'groceries')];
    // Act
    const r = suggest(['NEWCO 1'], known, cats);
    // Assert
    expect(r.get('NEWCO 1')).toEqual({ category_id: 'groceries', likeId: 'NEWCO 3' });
  });

  test('a category id missing from the list counts as unknown', () => {
    // Arrange
    const known = [m('NEWCO 2', 'ghost')];
    // Act
    const r = suggest(['NEWCO 1'], known, cats);
    // Assert
    expect(r.size).toBe(0);
  });
});
