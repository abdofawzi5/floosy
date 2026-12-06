import { readNonce } from './styleCache';

function docWithNonce(content: string): Document {
  const doc = document.implementation.createHTMLDocument();
  const meta = doc.createElement('meta');
  meta.name = 'csp-nonce';
  meta.content = content;
  doc.head.append(meta);
  return doc;
}

test('readNonce returns the nonce the middleware wrote', () => {
  // Arrange
  const doc = docWithNonce('bm9uY2U=');

  // Act
  const nonce = readNonce(doc);

  // Assert
  expect(nonce).toBe('bm9uY2U=');
});

test('readNonce ignores the unreplaced placeholder', () => {
  // Arrange
  const doc = docWithNonce('__CSP_NONCE__');

  // Act
  const nonce = readNonce(doc);

  // Assert
  expect(nonce).toBeUndefined();
});
