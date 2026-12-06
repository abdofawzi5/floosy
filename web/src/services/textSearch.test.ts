import { filterOptions, nextEnabled, normalize, optLabel, toggleValue } from './textSearch';

test.each([
  ['lower-cases', 'DEMO', 'demo'],
  ['folds alef variants', 'أحمد إبراهيم آمن ٱسم', 'احمد ابراهيم امن اسم'],
  ['drops Arabic diacritics', 'مَرْحَبًا', 'مرحبا'],
  ['drops tatweel', 'كـتـاب', 'كتاب'],
])('normalize %s', (_name, input, expected) => {
  // Arrange
  // (input from the table)

  // Act
  const result = normalize(input);

  // Assert
  expect(result).toBe(expected);
});

test.each([[null], [undefined]])('normalize(%s) is an empty string', (input) => {
  // Arrange
  // (input from the table)

  // Act
  const result = normalize(input);

  // Assert
  expect(result).toBe('');
});

test('optLabel gives Arabic in AR and English in EN', () => {
  // Arrange
  const o = { label: 'Food', labelAr: 'طعام' };

  // Act
  const result = optLabel(o, 'ar');

  // Assert
  expect(result).toBe('طعام');
});

test('optLabel falls back to the other language when one is missing', () => {
  // Arrange
  const o = { label: 'Food' };

  // Act
  const result = optLabel(o, 'ar');

  // Assert
  expect(result).toBe('Food');
});

test('optLabel is empty when there is no label at all', () => {
  // Arrange
  const o = {};

  // Act
  const result = optLabel(o, 'en');

  // Assert
  expect(result).toBe('');
});

const OPTIONS = [{ label: 'Groceries', labelAr: 'بقالة' }, { label: 'Fuel', labelAr: 'وقود' }, { label: 'Éclair' }];

test('filterOptions matches an Arabic query typed with a different alef', () => {
  // Arrange
  const options = [{ label: 'Gym', labelAr: 'أشتراك' }, { label: 'Fuel' }];

  // Act
  const result = filterOptions(options, 'اشتراك');

  // Assert
  expect(result).toEqual([options[0]]);
});

test('filterOptions matches either language, ignoring case', () => {
  // Arrange
  const query = 'GROC';

  // Act
  const result = filterOptions(OPTIONS, query);

  // Assert
  expect(result).toEqual([OPTIONS[0]]);
});

test('filterOptions returns everything for a blank query', () => {
  // Arrange
  const query = '   ';

  // Act
  const result = filterOptions(OPTIONS, query);

  // Assert
  expect(result).toBe(OPTIONS);
});

test('filterOptions returns nothing when no option matches', () => {
  // Arrange
  const query = 'zzz';

  // Act
  const result = filterOptions(OPTIONS, query);

  // Assert
  expect(result).toEqual([]);
});

test('toggleValue adds a missing value', () => {
  // Arrange
  const arr = ['a'];

  // Act
  const result = toggleValue(arr, 'b');

  // Assert
  expect(result).toEqual(['a', 'b']);
});

test('toggleValue removes a present value', () => {
  // Arrange
  const arr = ['a', 'b'];

  // Act
  const result = toggleValue(arr, 'a');

  // Assert
  expect(result).toEqual(['b']);
});

test('toggleValue does not change the input array', () => {
  // Arrange
  const arr = ['a'];

  // Act
  toggleValue(arr, 'b');

  // Assert
  expect(arr).toEqual(['a']);
});

const ITEMS = [{}, { disabled: true }, {}, { disabled: true }];

test.each([
  ['skips a disabled item going down', 0, 1, 2],
  ['skips a disabled item going up', 2, -1, 0],
  ['no wrap past the end', 2, 1, -1],
  ['no wrap past the start', 0, -1, -1],
] as const)('nextEnabled %s', (_name, from, dir, expected) => {
  // Arrange
  // (args from the table)

  // Act
  const result = nextEnabled(ITEMS, from, dir);

  // Assert
  expect(result).toBe(expected);
});
