import { createStyleCache, readNonce } from './styleCache';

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

test('the rtl cache mirrors left/right inside the mui layer', () => {
  // Arrange
  const cache = createStyleCache(undefined, 'rtl');
  const inserted: string[] = [];
  cache.sheet.insert = (rule) => { inserted.push(rule); };

  // Act
  cache.insert('.x', { name: 'x', styles: 'margin-left:4px;' }, cache.sheet, false);

  // Assert
  expect(inserted.join('')).toContain('@layer mui{.x{margin-right:4px;}}');
});
