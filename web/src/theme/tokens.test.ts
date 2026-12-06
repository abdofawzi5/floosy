import { parseTokens, token } from './tokens';

test('parseTokens reads the scheme block over :root', () => {
  // Arrange
  const css = ':root { --color-text: #111111; }\n[data-theme="dark"] { --color-text: #eeeeee; }\n[data-theme="light"] { --color-text: #222222; }';

  // Act
  const parsed = parseTokens(css);

  // Assert
  expect(parsed.dark['color-text']).toBe('#eeeeee');
});

test('token throws for a name that is not in tokens.css', () => {
  // Arrange
  const scheme = parseTokens(':root { --a: 1px; }').light;

  // Act
  const read = () => token(scheme, 'renamed');

  // Assert
  expect(read).toThrow('tokens.css has no --renamed');
});
