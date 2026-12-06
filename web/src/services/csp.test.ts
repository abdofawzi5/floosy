import { buildCsp, createNonce } from './csp';

test('createNonce returns a different value on each call', () => {
  // Arrange
  const first = createNonce();

  // Act
  const second = createNonce();

  // Assert
  expect(second).not.toBe(first);
});

test('buildCsp puts the nonce in style-src', () => {
  // Arrange
  const nonce = createNonce();

  // Act
  const csp = buildCsp(nonce);

  // Assert
  expect(csp).toContain(`style-src 'self' 'nonce-${nonce}';`);
});

test('buildCsp without a nonce keeps style-src strict', () => {
  // Arrange
  const nonce = undefined;

  // Act
  const csp = buildCsp(nonce);

  // Assert
  expect(csp).toContain("style-src 'self';");
});
